import { router, usePage } from '@inertiajs/react';
import {
    Bot,
    BotMessageSquare,
    ExternalLink,
    Loader2,
    MessageCircle,
    RotateCcw,
    Send,
    ShoppingCart,
    X,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { useEffect, useRef, useState } from 'react';
import { ChatMarkdown } from '@/components/chat-markdown';
import {
    GoldHairline,
    ModalPortal,
    luxuryStyles,
} from '@/components/luxury-ui';
import {
    buildWhatsAppUrl,
    formatArrayText,
    formatRupiah,
    isSafeHttpUrl,
} from '@/lib/format';
import chatbot from '@/routes/chatbot';
import pos from '@/routes/pos';
import type {
    ChatbotApiResponse,
    ChatbotHistoryEntry,
    ChatbotMessage,
    ChatbotMode,
    ChatbotProductRecommendation,
} from '@/types';

type PestChatbotModalProps = {
    open: boolean;
    onClose: () => void;
};

const STORAGE_KEY = 'ikhsantani.pestChatbot.v1';

const STARTER_PROMPTS = [
    'Tomat daun menguning dan ada bercak coklat',
    'Tanaman kentang kena busuk daun',
    'Cabai ada ulat grayak',
    'Banyak gulma rumput di kebun',
];

type StoredChatState = {
    sessionId: string;
    mode: ChatbotMode | null;
    messages: ChatbotMessage[];
};

type ChatbotHealthStatus = {
    status: string;
    driver: string;
    reachable: boolean;
};

function generateClientId(): string {
    if (
        typeof crypto !== 'undefined' &&
        typeof crypto.randomUUID === 'function'
    ) {
        return crypto.randomUUID();
    }

    return `chat-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function readStoredChatState(): StoredChatState {
    if (typeof window === 'undefined') {
        return {
            sessionId: generateClientId(),
            mode: null,
            messages: [],
        };
    }

    try {
        const raw = window.sessionStorage.getItem(STORAGE_KEY);
        if (!raw) {
            return {
                sessionId: generateClientId(),
                mode: null,
                messages: [],
            };
        }

        const parsed = JSON.parse(raw) as Partial<StoredChatState>;
        return {
            sessionId:
                typeof parsed.sessionId === 'string' &&
                parsed.sessionId.trim() !== ''
                    ? parsed.sessionId
                    : generateClientId(),
            mode:
                parsed.mode === 'mock' || parsed.mode === 'fastapi'
                    ? parsed.mode
                    : null,
            messages: Array.isArray(parsed.messages) ? parsed.messages : [],
        };
    } catch {
        return {
            sessionId: generateClientId(),
            mode: null,
            messages: [],
        };
    }
}

function readXsrfCookieToken(): string | null {
    if (typeof document === 'undefined') {
        return null;
    }

    const cookies = document.cookie ? document.cookie.split(';') : [];
    for (const cookie of cookies) {
        const [rawKey, ...rawValueParts] = cookie.trim().split('=');
        if (rawKey === 'XSRF-TOKEN') {
            return decodeURIComponent(rawValueParts.join('='));
        }
    }

    return null;
}

export function PestChatbotModal({ open, onClose }: PestChatbotModalProps) {
    const { store } = usePage().props;

    const [isMounted, setIsMounted] = useState(open);
    const [isVisible, setIsVisible] = useState(false);
    const [chatState, setChatState] = useState<StoredChatState>(() =>
        readStoredChatState(),
    );
    const [liveHealth, setLiveHealth] = useState<ChatbotHealthStatus | null>(
        null,
    );
    const [inputValue, setInputValue] = useState('');
    const [isSending, setIsSending] = useState(false);

    const inputRef = useRef<HTMLInputElement | null>(null);
    const messagesEndRef = useRef<HTMLDivElement | null>(null);

    if (open && !isMounted) {
        setIsMounted(true);
    }

    useEffect(() => {
        if (open) {
            let innerFrameId = 0;
            const outerFrameId = window.requestAnimationFrame(() => {
                innerFrameId = window.requestAnimationFrame(() => {
                    setIsVisible(true);
                });
            });

            return () => {
                window.cancelAnimationFrame(outerFrameId);
                window.cancelAnimationFrame(innerFrameId);
            };
        }

        if (!isMounted) {
            return;
        }

        const frameId = window.requestAnimationFrame(() => {
            setIsVisible(false);
        });
        const timerId = window.setTimeout(() => {
            setIsMounted(false);
        }, 250);

        return () => {
            window.cancelAnimationFrame(frameId);
            window.clearTimeout(timerId);
        };
    }, [open, isMounted]);

    useEffect(() => {
        if (typeof window === 'undefined') {
            return;
        }

        try {
            window.sessionStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(chatState),
            );
        } catch {
            // Abaikan error kuota storage agar chat tetap berjalan.
        }
    }, [chatState]);

    useEffect(() => {
        if (!open) {
            return;
        }

        const controller = new AbortController();
        fetch(chatbot.health.url(), {
            credentials: 'same-origin',
            headers: {
                Accept: 'application/json',
                'X-Requested-With': 'XMLHttpRequest',
            },
            signal: controller.signal,
        })
            .then((res) =>
                res.ok ? (res.json() as Promise<ChatbotHealthStatus>) : null,
            )
            .then((data) => {
                if (data) {
                    setLiveHealth(data);
                }
            })
            .catch(() => {
                // Abaikan jika dibatalkan atau jaringan offline.
            });

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onClose();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        const timer = window.setTimeout(() => {
            inputRef.current?.focus({ preventScroll: true });
            messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        }, 180);

        return () => {
            controller.abort();
            window.removeEventListener('keydown', handleKeyDown);
            window.clearTimeout(timer);
        };
    }, [open, onClose]);

    useEffect(() => {
        if (!open || !isVisible) {
            return;
        }

        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [chatState.messages.length, isSending, open, isVisible]);

    if (!isMounted) {
        return null;
    }

    const sendMessage = async (rawText: string) => {
        const messageText = rawText.trim();
        if (messageText === '' || isSending) {
            return;
        }

        const userMessage: ChatbotMessage = {
            id: generateClientId(),
            role: 'user',
            content: messageText,
            createdAt: new Date().toISOString(),
        };

        const history: ChatbotHistoryEntry[] = chatState.messages
            .filter((item) => !item.isError)
            .slice(-10)
            .map((item) => ({
                role: item.role,
                content: item.content,
            }));

        setInputValue('');
        setChatState((prev) => ({
            ...prev,
            messages: [...prev.messages, userMessage],
        }));
        setIsSending(true);

        try {
            const xsrfToken = readXsrfCookieToken();
            const headers: Record<string, string> = {
                Accept: 'application/json',
                'Content-Type': 'application/json',
                'X-Requested-With': 'XMLHttpRequest',
            };
            if (xsrfToken) {
                headers['X-XSRF-TOKEN'] = xsrfToken;
            }

            const response = await fetch(chatbot.messages.store.url(), {
                method: 'POST',
                credentials: 'same-origin',
                headers,
                body: JSON.stringify({
                    session_id: chatState.sessionId,
                    message: messageText,
                    history,
                }),
            });

            const payload = (await response.json().catch(() => null)) as
                | ChatbotApiResponse
                | { message?: string }
                | null;

            if (!response.ok || !payload || !('answer' in payload)) {
                const errorText =
                    payload && 'message' in payload && payload.message
                        ? payload.message
                        : response.status === 419
                          ? 'Sesi keamanan kedaluwarsa. Muat ulang halaman lalu coba lagi.'
                          : 'Maaf, asisten AI sedang tidak dapat memproses pertanyaan saat ini.';

                setChatState((prev) => ({
                    ...prev,
                    messages: [
                        ...prev.messages,
                        {
                            id: generateClientId(),
                            role: 'assistant',
                            content: errorText,
                            createdAt: new Date().toISOString(),
                            needsHumanConsultation: true,
                            isError: true,
                        },
                    ],
                }));
                return;
            }

            setChatState((prev) => ({
                sessionId: payload.session_id || prev.sessionId,
                mode: payload.mode,
                messages: [
                    ...prev.messages,
                    {
                        id: generateClientId(),
                        role: 'assistant',
                        content: payload.answer,
                        createdAt: new Date().toISOString(),
                        mode: payload.mode,
                        analysis: payload.analysis,
                        recommendedProducts: payload.recommended_products,
                        sources: payload.sources,
                        followUpQuestions: payload.follow_up_questions,
                        needsHumanConsultation:
                            payload.needs_human_consultation,
                    },
                ],
            }));
        } catch {
            setChatState((prev) => ({
                ...prev,
                messages: [
                    ...prev.messages,
                    {
                        id: generateClientId(),
                        role: 'assistant',
                        content:
                            'Koneksi ke server terputus. Periksa jaringan Anda atau konsultasikan langsung dengan Pak Usman.',
                        createdAt: new Date().toISOString(),
                        needsHumanConsultation: true,
                        isError: true,
                    },
                ],
            }));
        } finally {
            setIsSending(false);
        }
    };

    const handleSubmit = (event: FormEvent) => {
        event.preventDefault();
        void sendMessage(inputValue);
    };

    const handleResetChat = () => {
        if (isSending) {
            return;
        }

        setChatState({
            sessionId: generateClientId(),
            mode: chatState.mode,
            messages: [],
        });
        inputRef.current?.focus();
    };

    const handleAddToCashier = (product: ChatbotProductRecommendation) => {
        if (product.stock <= 0) {
            return;
        }

        onClose();

        const posPath = pos.index.url();
        if (
            typeof window !== 'undefined' &&
            window.location.pathname === posPath
        ) {
            window.dispatchEvent(
                new CustomEvent('tanipost:pos-add-product', {
                    detail: { productId: product.id },
                }),
            );
            return;
        }

        router.visit(
            pos.index.url({
                query: {
                    add_product: product.id,
                },
            }),
        );
    };

    const consultationHref = buildWhatsAppUrl(
        store.phone,
        `Sampurasun Pak Usman (${store.name}), saya mau konsultasi penanganan kendala tanaman petani.`,
    );

    const lastMessageId =
        chatState.messages.length > 0
            ? chatState.messages[chatState.messages.length - 1].id
            : null;

    const activeDriver = liveHealth?.driver ?? chatState.mode;
    const isFastApiOffline =
        liveHealth?.driver === 'fastapi' && !liveHealth.reachable;
    const badgeLabel = isFastApiOffline
        ? 'FastAPI Offline'
        : activeDriver === 'fastapi'
          ? 'AI Aktif'
          : 'Simulasi';

    return (
        <ModalPortal>
            <div
                className={`no-print fixed inset-0 z-50 flex items-end justify-center overflow-hidden pt-[max(0.75rem,env(safe-area-inset-top))] pr-[max(0.5rem,env(safe-area-inset-right))] pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(0.5rem,env(safe-area-inset-left))] backdrop-blur-[2px] transition-colors duration-250 ease-out motion-reduce:transition-none sm:items-end sm:justify-end sm:p-6 ${
                    isVisible
                        ? 'bg-[#060E0B]/50'
                        : 'pointer-events-none bg-[#060E0B]/0'
                }`}
                onClick={(event) => {
                    if (event.target === event.currentTarget) {
                        onClose();
                    }
                }}
            >
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="pest-chatbot-title"
                    className={`${luxuryStyles.modalCard} my-0 flex h-[min(88dvh,690px)] w-full origin-bottom flex-col transition-all duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none sm:max-w-[540px] sm:origin-bottom-right ${
                        isVisible
                            ? 'translate-y-0 scale-100 opacity-100'
                            : 'pointer-events-none translate-y-6 scale-95 opacity-0'
                    }`}
                >
                    {/* Header */}
                    <div className="relative flex shrink-0 items-center justify-between gap-3 border-b border-[#C8A96A]/25 bg-[#0B1B15] px-4 py-3 text-[#FAF7F0] sm:px-5">
                        <GoldHairline />

                        <div className="flex min-w-0 items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#C8A96A]/40 bg-[#C8A96A]/15 text-[#E8D2A0]">
                                <BotMessageSquare className="h-4 w-4" />
                            </div>
                            <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                    <h2
                                        id="pest-chatbot-title"
                                        className="truncate text-sm font-bold tracking-tight text-[#FAF7F0] sm:text-base"
                                    >
                                        Chatbot Solusi Hama
                                    </h2>
                                    <span
                                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                                            isFastApiOffline
                                                ? 'border-amber-400/45 bg-amber-500/20 text-amber-200'
                                                : activeDriver === 'fastapi'
                                                  ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                                                  : 'border-[#C8A96A]/35 bg-[#C8A96A]/15 text-[#E8D2A0]'
                                        }`}
                                    >
                                        <span
                                            aria-hidden="true"
                                            className={`h-1.5 w-1.5 rounded-full ${
                                                isFastApiOffline
                                                    ? 'bg-amber-400'
                                                    : activeDriver === 'fastapi'
                                                      ? 'bg-emerald-400'
                                                      : 'bg-[#E8D2A0]'
                                            }`}
                                        />
                                        {badgeLabel}
                                    </span>
                                </div>
                                <p className="truncate text-[11px] text-[#B6C2BC]">
                                    Rekomendasi obat kemasan &amp; cek stok{' '}
                                    {store.name}
                                </p>
                            </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                            {chatState.messages.length > 0 && (
                                <button
                                    type="button"
                                    onClick={handleResetChat}
                                    disabled={isSending}
                                    title="Mulai obrolan baru"
                                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.06] px-2.5 text-xs font-medium text-[#DFDBD0] transition-colors hover:bg-white/12 hover:text-white disabled:opacity-50"
                                >
                                    <RotateCcw className="h-3.5 w-3.5" />
                                    <span className="hidden sm:inline">
                                        Reset
                                    </span>
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={onClose}
                                title="Tutup chatbot (Esc)"
                                aria-label="Tutup chatbot solusi hama"
                                className="flex h-9 w-9 touch-manipulation items-center justify-center rounded-lg text-[#B6C2BC] transition-colors hover:bg-white/10 hover:text-white"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>
                    </div>

                    {/* Message Feed */}
                    <div className="min-h-0 flex-1 space-y-3.5 overflow-y-auto overscroll-contain p-3.5 sm:p-5">
                        {isFastApiOffline && (
                            <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-400/35 dark:bg-amber-400/10 dark:text-amber-200">
                                Mode <strong>FastAPI</strong> aktif, tetapi
                                server AI di{' '}
                                <code className="font-mono">
                                    127.0.0.1:8001
                                </code>{' '}
                                belum berjalan. Jalankan{' '}
                                <code className="font-mono">
                                    uvicorn app.main:app --port 8001
                                </code>{' '}
                                di folder{' '}
                                <code className="font-mono">ai_service</code>.
                            </div>
                        )}
                        {chatState.messages.length === 0 ? (
                            <div className="space-y-4">
                                <div
                                    className={`${luxuryStyles.subCard} flex items-start gap-3 p-4`}
                                >
                                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0B1B15] text-[#E8D2A0]">
                                        <Bot className="h-4 w-4" />
                                    </div>
                                    <div className="space-y-1.5 text-xs leading-relaxed text-[#2A322E] dark:text-[#DFDBD0]">
                                        <p className="font-semibold text-[#111815] dark:text-[#FAF7F0]">
                                            Sampurasun! Ada kendala tanaman apa
                                            hari ini?
                                        </p>
                                        <p>
                                            Tulis komoditas dan gejalanya
                                            (misal: daun bercak coklat,
                                            keriting, ulat grayak, atau gulma),
                                            saya bantu carikan produk kemasan
                                            yang tersedia di stok toko.
                                        </p>
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <p className="text-[11px] font-semibold tracking-[0.08em] text-[#626A65] uppercase dark:text-[#9BA9A2]">
                                        Contoh Pertanyaan Cepat
                                    </p>
                                    <div className="flex flex-wrap gap-2">
                                        {STARTER_PROMPTS.map((prompt) => (
                                            <button
                                                key={prompt}
                                                type="button"
                                                disabled={isSending}
                                                onClick={() =>
                                                    void sendMessage(prompt)
                                                }
                                                className="rounded-xl border border-[#DFD8CA] bg-[#FAF7F1] px-3 py-2 text-left text-xs font-medium text-[#111815] transition-all hover:border-[#C8A96A] hover:bg-[#F3ECDC] disabled:opacity-50 dark:border-white/12 dark:bg-white/[0.04] dark:text-[#FAF7F0] dark:hover:border-[#C8A96A]/50 dark:hover:bg-white/[0.08]"
                                            >
                                                {prompt}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        ) : (
                            chatState.messages.map((msg) => {
                                if (msg.role === 'user') {
                                    return (
                                        <div
                                            key={msg.id}
                                            className="flex justify-end"
                                        >
                                            <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-[#0B1B15] px-3.5 py-2.5 text-[13px] leading-relaxed text-[#FAF7F0] shadow-xs sm:text-[13.5px] dark:border dark:border-[#C8A96A]/35 dark:bg-[#C8A96A]/20">
                                                <p className="whitespace-pre-line">
                                                    {msg.content}
                                                </p>
                                            </div>
                                        </div>
                                    );
                                }

                                const hasAnalysis =
                                    Boolean(msg.analysis?.detected_crop) ||
                                    Boolean(msg.analysis?.detected_problem) ||
                                    Boolean(msg.analysis?.problem_type);
                                const products = msg.recommendedProducts ?? [];
                                const sources = msg.sources ?? [];
                                const followUps =
                                    msg.id === lastMessageId
                                        ? (msg.followUpQuestions ?? [])
                                        : [];

                                return (
                                    <div
                                        key={msg.id}
                                        className={`${luxuryStyles.subCard} space-y-3 p-3.5 sm:p-4 ${
                                            msg.isError
                                                ? 'border-rose-500/35 bg-rose-500/8 dark:border-rose-400/35 dark:bg-rose-400/10'
                                                : ''
                                        }`}
                                    >
                                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFEAE0]/90 pb-2.5 dark:border-white/10">
                                            <div className="flex items-center gap-2">
                                                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#0B1B15] text-[#E8D2A0]">
                                                    <Bot className="h-3.5 w-3.5" />
                                                </div>
                                                <span className="text-[11px] font-semibold tracking-tight text-[#3E4742] dark:text-[#C5CFC9]">
                                                    Asisten {store.name}
                                                </span>
                                            </div>

                                            {hasAnalysis && (
                                                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                                                    {msg.analysis
                                                        ?.detected_crop && (
                                                        <span className="rounded-full border border-[#C8A96A]/40 bg-[#C8A96A]/15 px-2.5 py-0.5 font-semibold text-[#7A6234] dark:text-[#E5C98E]">
                                                            {
                                                                msg.analysis
                                                                    .detected_crop
                                                            }
                                                        </span>
                                                    )}
                                                    {msg.analysis
                                                        ?.detected_problem && (
                                                        <span className="rounded-full border border-emerald-700/20 bg-emerald-500/12 px-2.5 py-0.5 font-medium text-[#0F3327] dark:border-emerald-400/25 dark:text-emerald-300">
                                                            {
                                                                msg.analysis
                                                                    .detected_problem
                                                            }
                                                        </span>
                                                    )}
                                                    {msg.analysis
                                                        ?.problem_type && (
                                                        <span className="rounded-full border border-[#DFD8CA] bg-[#FAF7F1] px-2.5 py-0.5 font-medium text-[#555F5A] dark:border-white/12 dark:bg-white/[0.06] dark:text-[#B6C2BC]">
                                                            {
                                                                msg.analysis
                                                                    .problem_type
                                                            }
                                                        </span>
                                                    )}
                                                </div>
                                            )}
                                        </div>

                                        <ChatMarkdown content={msg.content} />

                                        {products.length > 0 && (
                                            <div className="space-y-2 border-t border-[#EFEAE0] pt-3 dark:border-white/10">
                                                <p className="text-[11px] font-bold tracking-[0.06em] text-[#626A65] uppercase dark:text-[#9BA9A2]">
                                                    Produk Tersedia di{' '}
                                                    {store.name}
                                                </p>
                                                <div
                                                    className={`grid grid-cols-1 gap-2.5 ${
                                                        products.length > 1
                                                            ? 'sm:grid-cols-2'
                                                            : ''
                                                    }`}
                                                >
                                                    {products.map((product) => {
                                                        const isAvailable =
                                                            product.stock > 0;
                                                        const ingredientsText =
                                                            formatArrayText(
                                                                product.activeIngredient,
                                                            );

                                                        return (
                                                            <div
                                                                key={product.id}
                                                                className="flex flex-col justify-between rounded-xl border border-[#E5DFD2] bg-white p-3 shadow-2xs dark:border-white/10 dark:bg-white/[0.03]"
                                                            >
                                                                <div className="space-y-1.5">
                                                                    <div className="flex items-start justify-between gap-2">
                                                                        <span className="line-clamp-2 text-xs font-bold text-[#111815] dark:text-[#FAF7F0]">
                                                                            {
                                                                                product.name
                                                                            }
                                                                        </span>
                                                                        <span
                                                                            className={`shrink-0 rounded-md px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                                                                                isAvailable
                                                                                    ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300'
                                                                                    : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                                                                            }`}
                                                                        >
                                                                            {isAvailable
                                                                                ? `Stok ${product.stock}`
                                                                                : 'Habis'}
                                                                        </span>
                                                                    </div>

                                                                    <div className="text-[11px] text-[#626A65] dark:text-[#9BA9A2]">
                                                                        {
                                                                            product.unit
                                                                        }
                                                                    </div>

                                                                    {ingredientsText !==
                                                                        '' && (
                                                                        <p className="line-clamp-1 text-[11px] text-[#4E5752] dark:text-[#B6C2BC]">
                                                                            Bahan
                                                                            aktif:{' '}
                                                                            {
                                                                                ingredientsText
                                                                            }
                                                                        </p>
                                                                    )}

                                                                    {product.reason !==
                                                                        '' && (
                                                                        <p className="text-[11px] leading-snug text-[#626A65] dark:text-[#9BA9A2]">
                                                                            {
                                                                                product.reason
                                                                            }
                                                                        </p>
                                                                    )}
                                                                </div>

                                                                <div className="mt-2.5 flex items-center justify-between border-t border-[#EFEAE0] pt-2 dark:border-white/10">
                                                                    <span className="font-mono text-xs font-bold text-[#111815] dark:text-[#FAF7F0]">
                                                                        {formatRupiah(
                                                                            product.sellingPrice,
                                                                        )}
                                                                    </span>

                                                                    {isAvailable && (
                                                                        <button
                                                                            type="button"
                                                                            onClick={() =>
                                                                                handleAddToCashier(
                                                                                    product,
                                                                                )
                                                                            }
                                                                            className={`${luxuryStyles.primaryBtn} min-h-[32px] px-2.5 py-1 text-[11px]`}
                                                                        >
                                                                            <ShoppingCart className="h-3 w-3" />
                                                                            <span>
                                                                                Ke
                                                                                Kasir
                                                                            </span>
                                                                        </button>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        )}

                                        {sources.length > 0 && (
                                            <div className="flex flex-wrap items-center gap-1.5 border-t border-[#EFEAE0]/80 pt-2.5 text-[11px] text-[#626A65] dark:border-white/8 dark:text-[#9BA9A2]">
                                                <span>Sumber:</span>
                                                {sources.map((source, index) =>
                                                    source.url &&
                                                    isSafeHttpUrl(
                                                        source.url,
                                                    ) ? (
                                                        <a
                                                            key={`${source.title}-${index}`}
                                                            href={source.url}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="inline-flex items-center gap-1 rounded-md border border-[#E5DFD2] bg-white px-2 py-0.5 font-medium text-[#0F3327] transition-colors hover:border-[#C8A96A] hover:text-[#164234] dark:border-white/12 dark:bg-white/[0.04] dark:text-[#E5C98E]"
                                                        >
                                                            <span>
                                                                {source.title}
                                                            </span>
                                                            <ExternalLink className="h-2.5 w-2.5" />
                                                        </a>
                                                    ) : (
                                                        <span
                                                            key={`${source.title}-${index}`}
                                                            className="rounded-md border border-[#E5DFD2] bg-white px-2 py-0.5 font-medium text-[#2A322E] dark:border-white/12 dark:bg-white/[0.04] dark:text-[#DFDBD0]"
                                                        >
                                                            {source.title}
                                                        </span>
                                                    ),
                                                )}
                                            </div>
                                        )}

                                        {msg.needsHumanConsultation && (
                                            <div className="pt-0.5">
                                                <a
                                                    href={consultationHref}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="inline-flex min-h-[36px] items-center gap-2 rounded-xl border border-emerald-700/25 bg-emerald-600/10 px-3 py-1.5 text-xs font-semibold text-[#0F3327] transition-colors hover:bg-emerald-600/20 dark:border-emerald-400/30 dark:text-emerald-300 dark:hover:bg-emerald-400/15"
                                                >
                                                    <MessageCircle className="h-3.5 w-3.5" />
                                                    <span>
                                                        Konsultasi WhatsApp Pak
                                                        Usman ({store.phone})
                                                    </span>
                                                </a>
                                            </div>
                                        )}

                                        {followUps.length > 0 && (
                                            <div className="space-y-1.5 pt-0.5">
                                                <p className="text-[10px] font-semibold tracking-[0.04em] text-[#737B75] uppercase dark:text-[#8E9B95]">
                                                    Tanya Lanjutan ke Asisten
                                                </p>
                                                <div className="flex flex-wrap gap-1.5">
                                                    {followUps.map((prompt) => (
                                                        <button
                                                            key={prompt}
                                                            type="button"
                                                            disabled={isSending}
                                                            onClick={() =>
                                                                void sendMessage(
                                                                    prompt,
                                                                )
                                                            }
                                                            className="rounded-lg border border-[#DFD8CA] bg-white px-2.5 py-1 text-left text-[11px] font-medium text-[#2A322E] transition-colors hover:border-[#C8A96A] hover:bg-[#FAF7F1] disabled:opacity-50 dark:border-white/12 dark:bg-white/[0.04] dark:text-[#DFDBD0] dark:hover:border-[#C8A96A]/45"
                                                        >
                                                            {prompt}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                );
                            })
                        )}

                        {isSending && (
                            <div
                                className={`${luxuryStyles.subCard} inline-flex items-center gap-2.5 px-3.5 py-2.5 text-xs text-[#626A65] dark:text-[#9BA9A2]`}
                            >
                                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#0B1B15] text-[#E8D2A0]">
                                    <Bot className="h-3.5 w-3.5" />
                                </div>
                                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0F3327] dark:text-[#E5C98E]" />
                                <span>
                                    Mencari solusi &amp; mengecek stok toko...
                                </span>
                            </div>
                        )}

                        <div ref={messagesEndRef} />
                    </div>

                    {/* Composer */}
                    <div className="shrink-0 border-t border-[#EFEAE0] bg-[#FAF7F1]/90 px-4 py-3 sm:px-5 dark:border-white/10 dark:bg-white/[0.025]">
                        <form
                            onSubmit={handleSubmit}
                            className="flex items-center gap-2"
                        >
                            <input
                                ref={inputRef}
                                type="text"
                                value={inputValue}
                                onChange={(e) => setInputValue(e.target.value)}
                                placeholder="Tulis tanaman & keluhan: misal tomat bercak coklat..."
                                maxLength={1000}
                                disabled={isSending}
                                className={`${luxuryStyles.input} min-h-[42px] flex-1 px-3.5 py-2`}
                            />
                            <button
                                type="submit"
                                disabled={isSending || inputValue.trim() === ''}
                                aria-label="Kirim pesan"
                                className={`${luxuryStyles.primaryBtn} h-[42px] shrink-0 px-4 text-xs`}
                            >
                                <Send className="h-4 w-4" />
                                <span className="hidden sm:inline">Kirim</span>
                            </button>
                        </form>
                        <p className="mt-2 text-[10px] leading-normal text-[#737B75] dark:text-[#8E9B95]">
                            IkhsanTani menjual produk kemasan pabrikan jadi.
                            Aturan pakai &amp; takaran mengikuti label kemasan
                            resmi.
                        </p>
                    </div>
                </div>
            </div>
        </ModalPortal>
    );
}
