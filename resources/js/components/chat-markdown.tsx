import type { ReactNode } from 'react';
import { isSafeHttpUrl } from '@/lib/format';

type ChatMarkdownProps = {
    content: string;
    className?: string;
};

type MarkdownBlock =
    | { type: 'heading'; level: number; text: string }
    | { type: 'sectionLabel'; text: string }
    | { type: 'callout'; text: string }
    | { type: 'blockquote'; lines: string[] }
    | { type: 'code'; lines: string[] }
    | { type: 'hr' }
    | { type: 'ul'; items: { text: string; indent: number }[] }
    | { type: 'ol'; items: { text: string; numberText: string }[] }
    | { type: 'table'; headers: string[]; rows: string[][] }
    | { type: 'paragraph'; lines: string[] };

const INLINE_TOKEN_REGEX =
    /(\[[^\]]+\]\([^)]+\)|`[^`]+`|\*\*\*[^*]+\*\*\*|\*\*[^*]+\*\*|__[^_]+__|(?<!\*)\*[^*\n]+\*(?!\*)|(?<!\w)_[^_\n]+_(?!\w)|https?:\/\/[^\s<>"')]+)/g;

function stripWrappingEmphasis(text: string): string {
    const trimmed = text.trim();
    if (
        (trimmed.startsWith('**') &&
            trimmed.endsWith('**') &&
            trimmed.length > 4) ||
        (trimmed.startsWith('__') &&
            trimmed.endsWith('__') &&
            trimmed.length > 4)
    ) {
        return trimmed.slice(2, -2).trim();
    }
    if (
        (trimmed.startsWith('*') &&
            trimmed.endsWith('*') &&
            !trimmed.startsWith('**') &&
            trimmed.length > 2) ||
        (trimmed.startsWith('_') &&
            trimmed.endsWith('_') &&
            !trimmed.startsWith('__') &&
            trimmed.length > 2)
    ) {
        return trimmed.slice(1, -1).trim();
    }

    return trimmed;
}

function isCalloutLine(line: string): boolean {
    const unwrapped = stripWrappingEmphasis(line);
    return /^(catatan|penting|perhatian|disclaimer)\s*:/i.test(unwrapped);
}

function isSectionLabelLine(line: string): boolean {
    const trimmed = line.trim();
    if (trimmed === '' || trimmed.length > 72) {
        return false;
    }

    const unwrapped = stripWrappingEmphasis(trimmed);
    return (
        unwrapped.endsWith(':') &&
        !unwrapped.includes('http://') &&
        !unwrapped.includes('https://')
    );
}

function isTableSeparator(line: string): boolean {
    const trimmed = line.trim();
    return (
        trimmed.includes('|') && /^\|?[\s:-]+(?:\|[\s:-]+)+\|?$/.test(trimmed)
    );
}

function splitTableRow(line: string): string[] {
    return line
        .trim()
        .replace(/^\|/, '')
        .replace(/\|$/, '')
        .split('|')
        .map((cell) => cell.trim());
}

function parseBlocks(raw: string): MarkdownBlock[] {
    const lines = raw.replace(/\r\n?/g, '\n').split('\n');
    const blocks: MarkdownBlock[] = [];
    let idx = 0;

    while (idx < lines.length) {
        const line = lines[idx];
        const trimmed = line.trim();

        if (trimmed === '') {
            idx += 1;
            continue;
        }

        // Fenced code block
        if (trimmed.startsWith('```')) {
            const codeLines: string[] = [];
            idx += 1;
            while (idx < lines.length && !lines[idx].trim().startsWith('```')) {
                codeLines.push(lines[idx]);
                idx += 1;
            }
            if (idx < lines.length) {
                idx += 1;
            }
            blocks.push({ type: 'code', lines: codeLines });
            continue;
        }

        // Horizontal rule
        if (/^(?:---|\*\*\*|___)$/.test(trimmed)) {
            blocks.push({ type: 'hr' });
            idx += 1;
            continue;
        }

        // Headings (# .. ####)
        const headingMatch = /^(#{1,4})\s+(.+)$/.exec(trimmed);
        if (headingMatch) {
            blocks.push({
                type: 'heading',
                level: headingMatch[1].length,
                text: headingMatch[2].trim(),
            });
            idx += 1;
            continue;
        }

        // Markdown table
        if (
            trimmed.includes('|') &&
            idx + 1 < lines.length &&
            isTableSeparator(lines[idx + 1])
        ) {
            const headers = splitTableRow(trimmed);
            idx += 2;
            const rows: string[][] = [];
            while (
                idx < lines.length &&
                lines[idx].trim() !== '' &&
                lines[idx].trim().includes('|')
            ) {
                rows.push(splitTableRow(lines[idx]));
                idx += 1;
            }
            blocks.push({ type: 'table', headers, rows });
            continue;
        }

        // Blockquote (> ...)
        if (/^>\s?/.test(trimmed)) {
            const quoteLines: string[] = [];
            while (idx < lines.length && /^>\s?/.test(lines[idx].trim())) {
                quoteLines.push(lines[idx].trim().replace(/^>\s?/, ''));
                idx += 1;
            }
            blocks.push({ type: 'blockquote', lines: quoteLines });
            continue;
        }

        // Standalone advisory/disclaimer note (*Catatan: ...* or Catatan: ...)
        if (isCalloutLine(trimmed)) {
            blocks.push({
                type: 'callout',
                text: stripWrappingEmphasis(trimmed),
            });
            idx += 1;
            continue;
        }

        // Unordered list (-, *, +, bullet dot)
        if (/^\s*(?:[-*+•])\s+(.+)$/.test(line)) {
            const items: { text: string; indent: number }[] = [];
            while (idx < lines.length) {
                const match = /^(\s*)(?:[-*+•])\s+(.+)$/.exec(lines[idx]);
                if (!match) {
                    break;
                }
                items.push({
                    indent: match[1].length >= 2 ? 1 : 0,
                    text: match[2].trim(),
                });
                idx += 1;
            }
            blocks.push({ type: 'ul', items });
            continue;
        }

        // Ordered list (1. ..., 2) ...)
        if (/^\s*\d+[.)]\s+(.+)$/.test(line)) {
            const items: { text: string; numberText: string }[] = [];
            while (idx < lines.length) {
                const match = /^\s*(\d+)[.)]\s+(.+)$/.exec(lines[idx]);
                if (!match) {
                    break;
                }
                items.push({
                    numberText: match[1],
                    text: match[2].trim(),
                });
                idx += 1;
            }
            blocks.push({ type: 'ol', items });
            continue;
        }

        // Short section label ending with ":" (e.g. "Langkah awal:")
        if (isSectionLabelLine(trimmed)) {
            blocks.push({
                type: 'sectionLabel',
                text: stripWrappingEmphasis(trimmed),
            });
            idx += 1;
            continue;
        }

        // Regular paragraph (stop before next structural marker)
        const paragraphLines: string[] = [];
        while (idx < lines.length) {
            const cur = lines[idx];
            const curTrim = cur.trim();
            if (
                curTrim === '' ||
                curTrim.startsWith('```') ||
                /^(?:---|\*\*\*|___)$/.test(curTrim) ||
                /^#{1,4}\s+/.test(curTrim) ||
                /^>\s?/.test(curTrim) ||
                /^\s*(?:[-*+•])\s+/.test(cur) ||
                /^\s*\d+[.)]\s+/.test(cur) ||
                isCalloutLine(curTrim) ||
                isSectionLabelLine(curTrim) ||
                (curTrim.includes('|') &&
                    idx + 1 < lines.length &&
                    isTableSeparator(lines[idx + 1]))
            ) {
                break;
            }
            paragraphLines.push(curTrim);
            idx += 1;
        }

        if (paragraphLines.length > 0) {
            blocks.push({ type: 'paragraph', lines: paragraphLines });
        }
    }

    return blocks;
}

function renderInline(text: string, keyPrefix: string): ReactNode[] {
    const nodes: ReactNode[] = [];
    const regex = new RegExp(INLINE_TOKEN_REGEX.source, 'g');
    let lastIndex = 0;
    let tokenIndex = 0;

    for (const match of text.matchAll(regex)) {
        const matched = match[0];
        const matchStart = match.index ?? 0;

        if (matchStart > lastIndex) {
            nodes.push(text.slice(lastIndex, matchStart));
        }

        const key = `${keyPrefix}-${tokenIndex}`;
        tokenIndex += 1;

        if (matched.startsWith('[') && matched.includes('](')) {
            const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(matched);
            if (linkMatch && isSafeHttpUrl(linkMatch[2])) {
                nodes.push(
                    <a
                        key={key}
                        href={linkMatch[2].trim()}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-[#0F3327] underline decoration-[#C8A96A]/70 underline-offset-2 hover:text-[#164234] dark:text-[#E8D2A0]"
                    >
                        {linkMatch[1]}
                    </a>,
                );
            } else {
                nodes.push(linkMatch ? linkMatch[1] : matched);
            }
        } else if (matched.startsWith('`') && matched.endsWith('`')) {
            nodes.push(
                <code
                    key={key}
                    className="rounded-md bg-[#EFEAE0]/80 px-1.5 py-0.5 font-mono text-[0.88em] text-[#111815] dark:bg-white/10 dark:text-[#E8D2A0]"
                >
                    {matched.slice(1, -1)}
                </code>,
            );
        } else if (matched.startsWith('***') && matched.endsWith('***')) {
            nodes.push(
                <strong
                    key={key}
                    className="font-semibold text-[#111815] italic dark:text-[#FAF7F0]"
                >
                    {matched.slice(3, -3)}
                </strong>,
            );
        } else if (
            (matched.startsWith('**') && matched.endsWith('**')) ||
            (matched.startsWith('__') && matched.endsWith('__'))
        ) {
            nodes.push(
                <strong
                    key={key}
                    className="font-semibold text-[#111815] dark:text-[#FAF7F0]"
                >
                    {matched.slice(2, -2)}
                </strong>,
            );
        } else if (
            (matched.startsWith('*') && matched.endsWith('*')) ||
            (matched.startsWith('_') && matched.endsWith('_'))
        ) {
            nodes.push(
                <em
                    key={key}
                    className="text-[#232D28] italic dark:text-[#EAE6DC]"
                >
                    {matched.slice(1, -1)}
                </em>,
            );
        } else if (isSafeHttpUrl(matched)) {
            nodes.push(
                <a
                    key={key}
                    href={matched}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium break-all text-[#0F3327] underline decoration-[#C8A96A]/70 underline-offset-2 hover:text-[#164234] dark:text-[#E8D2A0]"
                >
                    {matched}
                </a>,
            );
        } else {
            nodes.push(matched);
        }

        lastIndex = matchStart + matched.length;
    }

    if (lastIndex < text.length) {
        nodes.push(text.slice(lastIndex));
    }

    return nodes;
}

export function ChatMarkdown({ content, className = '' }: ChatMarkdownProps) {
    const blocks = parseBlocks(content);

    return (
        <div
            className={`space-y-2.5 text-[13px] leading-[1.62] text-[#222B26] sm:text-[13.5px] dark:text-[#E8E4DA] ${className}`}
        >
            {blocks.map((block, index) => {
                const key = `md-block-${index}`;

                switch (block.type) {
                    case 'heading': {
                        const sizeClass =
                            block.level <= 2
                                ? 'text-[14px] sm:text-[15px] font-bold pt-0.5'
                                : 'text-[13px] sm:text-[13.5px] font-semibold';
                        return (
                            <p
                                key={key}
                                className={`${sizeClass} tracking-tight text-[#111815] dark:text-[#FAF7F0]`}
                            >
                                {renderInline(block.text, key)}
                            </p>
                        );
                    }

                    case 'sectionLabel':
                        return (
                            <p
                                key={key}
                                className="pt-0.5 text-[12.5px] font-semibold tracking-tight text-[#0F3327] sm:text-[13px] dark:text-[#E8D2A0]"
                            >
                                {renderInline(block.text, key)}
                            </p>
                        );

                    case 'callout':
                        return (
                            <div
                                key={key}
                                className="rounded-xl border border-l-2 border-[#C8A96A]/35 border-l-[#C8A96A] bg-[#FAF6EC]/90 px-3 py-2 text-[12px] leading-relaxed text-[#4C4435] dark:border-[#C8A96A]/30 dark:border-l-[#C8A96A] dark:bg-[#C8A96A]/[0.08] dark:text-[#EAE3D2]"
                            >
                                {renderInline(block.text, key)}
                            </div>
                        );

                    case 'blockquote':
                        return (
                            <blockquote
                                key={key}
                                className="space-y-1 border-l-2 border-[#C8A96A]/70 pl-3 text-[12.5px] text-[#4E5752] italic dark:text-[#C5CFC9]"
                            >
                                {block.lines.map((qLine, qIdx) => (
                                    <p key={`${key}-q-${qIdx}`}>
                                        {renderInline(
                                            qLine,
                                            `${key}-q-${qIdx}`,
                                        )}
                                    </p>
                                ))}
                            </blockquote>
                        );

                    case 'code':
                        return (
                            <pre
                                key={key}
                                className="scrollbar-sleek overflow-x-auto rounded-xl border border-[#E5DFD2] bg-[#FAF7F1] p-2.5 font-mono text-[11.5px] leading-relaxed text-[#111815] dark:border-white/10 dark:bg-black/25 dark:text-[#E8D2A0]"
                            >
                                <code>{block.lines.join('\n')}</code>
                            </pre>
                        );

                    case 'hr':
                        return (
                            <hr
                                key={key}
                                className="border-[#EFEAE0] dark:border-white/10"
                            />
                        );

                    case 'ul':
                        return (
                            <ul key={key} className="space-y-1.5">
                                {block.items.map((item, itemIdx) => (
                                    <li
                                        key={`${key}-li-${itemIdx}`}
                                        className={`flex items-start gap-2.5 ${
                                            item.indent > 0 ? 'pl-4' : ''
                                        }`}
                                    >
                                        <span
                                            aria-hidden="true"
                                            className={`mt-[0.52em] h-1.5 w-1.5 shrink-0 rounded-full ${
                                                item.indent > 0
                                                    ? 'border border-[#0F3327]/50 dark:border-[#C8A96A]/60'
                                                    : 'bg-[#0F3327]/75 dark:bg-[#C8A96A]'
                                            }`}
                                        />
                                        <span className="min-w-0 flex-1">
                                            {renderInline(
                                                item.text,
                                                `${key}-li-${itemIdx}`,
                                            )}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        );

                    case 'ol':
                        return (
                            <ol key={key} className="space-y-1.5">
                                {block.items.map((item, itemIdx) => (
                                    <li
                                        key={`${key}-oli-${itemIdx}`}
                                        className="flex items-start gap-2"
                                    >
                                        <span className="mt-[0.12em] inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-md bg-[#0F3327]/8 px-1 font-mono text-[11px] font-semibold text-[#0F3327] dark:bg-[#C8A96A]/15 dark:text-[#E8D2A0]">
                                            {item.numberText}
                                        </span>
                                        <span className="min-w-0 flex-1">
                                            {renderInline(
                                                item.text,
                                                `${key}-oli-${itemIdx}`,
                                            )}
                                        </span>
                                    </li>
                                ))}
                            </ol>
                        );

                    case 'table':
                        return (
                            <div
                                key={key}
                                className="scrollbar-sleek overflow-x-auto rounded-xl border border-[#E5DFD2] dark:border-white/10"
                            >
                                <table className="w-full border-collapse text-left text-[12px]">
                                    <thead className="bg-[#FAF7F1] text-[#111815] dark:bg-white/[0.05] dark:text-[#FAF7F0]">
                                        <tr>
                                            {block.headers.map(
                                                (header, hIdx) => (
                                                    <th
                                                        key={`${key}-h-${hIdx}`}
                                                        className="border-b border-[#E5DFD2] px-2.5 py-1.5 font-semibold dark:border-white/10"
                                                    >
                                                        {renderInline(
                                                            header,
                                                            `${key}-h-${hIdx}`,
                                                        )}
                                                    </th>
                                                ),
                                            )}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {block.rows.map((row, rIdx) => (
                                            <tr
                                                key={`${key}-r-${rIdx}`}
                                                className="border-b border-[#EFEAE0] last:border-b-0 odd:bg-white even:bg-[#FCFBF8] dark:border-white/8 dark:odd:bg-transparent dark:even:bg-white/[0.02]"
                                            >
                                                {block.headers.map(
                                                    (_h, cIdx) => (
                                                        <td
                                                            key={`${key}-r-${rIdx}-c-${cIdx}`}
                                                            className="px-2.5 py-1.5 align-top"
                                                        >
                                                            {renderInline(
                                                                row[cIdx] ?? '',
                                                                `${key}-r-${rIdx}-c-${cIdx}`,
                                                            )}
                                                        </td>
                                                    ),
                                                )}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        );

                    case 'paragraph':
                        return (
                            <p key={key}>
                                {block.lines.map((pLine, pIdx) => (
                                    <span key={`${key}-p-${pIdx}`}>
                                        {pIdx > 0 && <br />}
                                        {renderInline(
                                            pLine,
                                            `${key}-p-${pIdx}`,
                                        )}
                                    </span>
                                ))}
                            </p>
                        );
                }
            })}
        </div>
    );
}
