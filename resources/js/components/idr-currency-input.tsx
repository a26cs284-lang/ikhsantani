import type { ChangeEvent, KeyboardEvent } from 'react';
import { useLayoutEffect, useRef } from 'react';
import { luxuryStyles } from '@/components/luxury-ui';
import { formatIdrNumber, parseIdrNumber } from '@/lib/format';

type IdrCurrencyInputProps = {
    value: number | null;
    onChange: (value: number | null) => void;
    placeholder?: string;
    required?: boolean;
    disabled?: boolean;
    id?: string;
    name?: string;
    className?: string;
    ariaLabel?: string;
};

function countDigits(text: string): number {
    return text.replace(/\D/g, '').length;
}

function caretIndexForDigitCount(
    formatted: string,
    digitCount: number,
): number {
    if (digitCount <= 0) {
        return 0;
    }

    let seen = 0;
    for (let i = 0; i < formatted.length; i += 1) {
        if (formatted[i] >= '0' && formatted[i] <= '9') {
            seen += 1;
            if (seen === digitCount) {
                return i + 1;
            }
        }
    }

    return formatted.length;
}

/**
 * Formatted IDR numeric input that displays thousand separators (e.g. 100.000) while emitting integer values.
 */
export function IdrCurrencyInput({
    value,
    onChange,
    placeholder,
    required = false,
    disabled = false,
    id,
    name,
    className = '',
    ariaLabel,
}: IdrCurrencyInputProps) {
    const inputRef = useRef<HTMLInputElement | null>(null);
    const pendingDigitCaretRef = useRef<number | null>(null);

    const formattedValue = formatIdrNumber(value);

    useLayoutEffect(() => {
        const el = inputRef.current;
        const targetDigitCount = pendingDigitCaretRef.current;
        if (!el || targetDigitCount === null) {
            return;
        }

        pendingDigitCaretRef.current = null;
        if (document.activeElement === el) {
            const pos = caretIndexForDigitCount(el.value, targetDigitCount);
            el.setSelectionRange(pos, pos);
        }
    });

    const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
        const raw = e.target.value;
        const selectionStart = e.target.selectionStart ?? raw.length;
        const digitsBeforeCaret = countDigits(raw.slice(0, selectionStart));

        const nextValue = parseIdrNumber(raw);
        const nextFormatted = formatIdrNumber(nextValue);

        if (nextValue === value) {
            e.target.value = nextFormatted;
            const pos = caretIndexForDigitCount(
                nextFormatted,
                digitsBeforeCaret,
            );
            e.target.setSelectionRange(pos, pos);
            return;
        }

        pendingDigitCaretRef.current = digitsBeforeCaret;
        onChange(nextValue);
    };

    const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
        const el = e.currentTarget;
        const start = el.selectionStart;
        const end = el.selectionEnd;

        if (start === null || start !== end) {
            return;
        }

        if (
            e.key === 'Backspace' &&
            start >= 2 &&
            el.value[start - 1] === '.'
        ) {
            e.preventDefault();
            const withoutDigit =
                el.value.slice(0, start - 2) + el.value.slice(start);
            pendingDigitCaretRef.current = countDigits(
                el.value.slice(0, start - 2),
            );
            onChange(parseIdrNumber(withoutDigit));
            return;
        }

        if (
            e.key === 'Delete' &&
            start + 1 < el.value.length &&
            el.value[start] === '.'
        ) {
            e.preventDefault();
            const withoutDigit =
                el.value.slice(0, start + 1) + el.value.slice(start + 2);
            pendingDigitCaretRef.current = countDigits(
                el.value.slice(0, start),
            );
            onChange(parseIdrNumber(withoutDigit));
        }
    };

    return (
        <div className="relative">
            <span
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 border-r border-[#DDD6C8] pr-2 font-mono text-[11px] font-semibold tracking-wider text-[#737B75] select-none dark:border-white/12 dark:text-[#9BA9A2]"
            >
                IDR
            </span>
            <input
                ref={inputRef}
                id={id}
                name={name}
                type="text"
                inputMode="numeric"
                autoComplete="off"
                required={required}
                disabled={disabled}
                aria-label={ariaLabel}
                placeholder={placeholder}
                value={formattedValue}
                onChange={handleChange}
                onKeyDown={handleKeyDown}
                className={`${luxuryStyles.input} pr-3 pl-14 ${className}`}
            />
        </div>
    );
}
