import type { ReactNode } from 'react';
import { IkhsanTaniNavbar } from '@/components/ikhsan-tani-navbar';

export default function IkhsanTaniLayout({
    children,
}: {
    children: ReactNode;
}) {
    return (
        <div className="flex min-h-screen flex-col bg-slate-50/70 font-sans text-slate-900">
            <IkhsanTaniNavbar mode="admin" />
            <main className="mx-auto w-full max-w-7xl flex-1 px-3.5 py-5 pb-24 sm:px-6 sm:pb-8 lg:px-8">
                {children}
            </main>
        </div>
    );
}
