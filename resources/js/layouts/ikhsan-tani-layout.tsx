import { router } from '@inertiajs/react';
import { BotMessageSquare } from 'lucide-react';
import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { IkhsanTaniNavbar } from '@/components/ikhsan-tani-navbar';
import { PestChatbotModal } from '@/components/pest-chatbot-modal';

function hasChatbotQueryParam(): boolean {
    if (typeof window === 'undefined') {
        return false;
    }

    return new URLSearchParams(window.location.search).get('chatbot') === '1';
}

function stripChatbotQueryParam(): void {
    if (typeof window === 'undefined') {
        return;
    }

    const url = new URL(window.location.href);
    if (url.searchParams.has('chatbot')) {
        url.searchParams.delete('chatbot');
        window.history.replaceState(
            window.history.state,
            '',
            url.pathname + url.search + url.hash,
        );
    }
}

export default function IkhsanTaniLayout({
    children,
}: {
    children: ReactNode;
}) {
    const [isChatbotOpen, setIsChatbotOpen] = useState<boolean>(() =>
        hasChatbotQueryParam(),
    );

    useEffect(() => {
        if (hasChatbotQueryParam()) {
            stripChatbotQueryParam();
        }

        return router.on('navigate', () => {
            if (hasChatbotQueryParam()) {
                setIsChatbotOpen(true);
                stripChatbotQueryParam();
            }
        });
    }, []);

    return (
        <div className="relative flex min-h-screen flex-col overflow-x-clip bg-[#F7F4EE] font-sans text-[#141A17] antialiased transition-colors duration-300 dark:bg-[#090D0B]">
            {/* Ambient background glow matching luxury auth canvas */}
            <div
                aria-hidden="true"
                className="no-print pointer-events-none fixed inset-0 overflow-hidden"
            >
                <div className="absolute -top-40 right-[-8%] h-[460px] w-[460px] rounded-full bg-[#C8A96A]/14 blur-[120px] dark:bg-[#C8A96A]/10" />
                <div className="absolute -bottom-40 left-[12%] h-[420px] w-[420px] rounded-full bg-[#164A39]/10 blur-[130px] dark:bg-[#164A39]/18" />
            </div>

            <IkhsanTaniNavbar />

            <main className="relative z-10 mx-auto w-full max-w-7xl flex-1 px-3.5 py-5 pb-28 sm:px-6 sm:py-6 sm:pb-24 lg:px-8">
                {children}
            </main>

            <div
                className={`no-print group fixed right-4 bottom-[74px] z-40 flex items-center gap-2.5 transition-all duration-200 ease-out motion-reduce:transition-none sm:right-6 sm:bottom-6 ${
                    isChatbotOpen
                        ? 'pointer-events-none translate-y-2 scale-90 opacity-0'
                        : 'translate-y-0 scale-100 opacity-100'
                }`}
            >
                <span
                    aria-hidden="true"
                    className="pointer-events-none hidden translate-x-1 rounded-xl border border-[#C8A96A]/35 bg-[#0B1B15]/95 px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-[#FAF7F0] opacity-0 shadow-lg backdrop-blur-md transition-all duration-150 group-focus-within:translate-x-0 group-focus-within:opacity-100 group-hover:translate-x-0 group-hover:opacity-100 sm:block dark:border-white/15 dark:bg-[#141D1A]/95"
                >
                    Tanya AI Solusi Hama
                </span>

                <button
                    type="button"
                    onClick={() => setIsChatbotOpen(true)}
                    aria-label="Buka Chatbot Solusi Hama"
                    aria-haspopup="dialog"
                    aria-expanded={isChatbotOpen}
                    aria-hidden={isChatbotOpen}
                    tabIndex={isChatbotOpen ? -1 : 0}
                    className="relative flex h-12 w-12 touch-manipulation items-center justify-center rounded-full border border-[#C8A96A]/55 bg-gradient-to-b from-[#164234] to-[#0B1B15] text-[#FAF7F0] shadow-[0_14px_30px_-8px_rgba(11,27,21,0.75)] transition-all duration-200 ease-out hover:-translate-y-0.5 hover:scale-105 hover:border-[#C8A96A] hover:shadow-[0_18px_36px_-8px_rgba(11,27,21,0.85)] active:scale-95 sm:h-14 sm:w-14 dark:border-[#DFC180]/45 dark:from-[#E1C382] dark:to-[#C49F57] dark:text-[#0C1410]"
                >
                    <BotMessageSquare className="h-5 w-5 text-[#E5C98E] sm:h-6 sm:w-6 dark:text-[#0C1410]" />
                    <span
                        aria-hidden="true"
                        className="absolute top-0.5 right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-[#0B1B15] dark:bg-emerald-700 dark:ring-[#D4B26E]"
                    />
                </button>
            </div>

            <PestChatbotModal
                open={isChatbotOpen}
                onClose={() => setIsChatbotOpen(false)}
            />
        </div>
    );
}
