import { Link, usePage } from '@inertiajs/react';
import {
    BookOpen,
    ChevronDown,
    ExternalLink,
    LayoutDashboard,
    Package,
    ShoppingCart,
    Sparkles,
    Store,
} from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { UserMenuContent } from '@/components/user-menu-content';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { useInitials } from '@/hooks/use-initials';
import { dashboard, home, login } from '@/routes';
import advisories from '@/routes/advisories';
import debts from '@/routes/debts';
import inventory from '@/routes/inventory';
import pos from '@/routes/pos';

type NavbarProps = {
    mode: 'admin' | 'public';
};

export function IkhsanTaniNavbar({ mode }: NavbarProps) {
    const { auth, navCounts } = usePage().props;
    const { isCurrentOrParentUrl, isCurrentUrl } = useCurrentUrl();
    const getInitials = useInitials();

    const lowStockCount = navCounts?.lowStockCount ?? 0;
    const unpaidDebtCount = navCounts?.unpaidDebtCount ?? 0;

    const isDashboard = isCurrentUrl(dashboard());
    const isInventory = isCurrentOrParentUrl(inventory.index());
    const isPos = isCurrentOrParentUrl(pos.index());
    const isDebts = isCurrentOrParentUrl(debts.index());
    const isAdvisories = isCurrentOrParentUrl(advisories.index());

    return (
        <>
            <header className="no-print sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md transition-all">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <div className="flex h-16 items-center justify-between gap-4">
                        {/* Zone 1: Brand Wordmark & Local Trust */}
                        <div className="flex shrink-0 items-center gap-3">
                            <Link
                                href={mode === 'admin' ? dashboard() : home()}
                                className="-m-1 flex items-center gap-2.5 rounded-lg p-1 text-left transition-opacity hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                            >
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-700 text-white shadow-xs">
                                    <Store className="h-5 w-5 text-emerald-100" />
                                </div>
                                <div>
                                    <div className="flex items-center gap-1.5">
                                        <span className="block text-base leading-tight font-bold tracking-tight whitespace-nowrap text-slate-900">
                                            Ikhsan Tani
                                        </span>
                                        <span className="hidden rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold tracking-wider text-emerald-800 uppercase sm:inline-block">
                                            Cikajang
                                        </span>
                                    </div>
                                    <span className="block text-[11px] leading-tight font-medium whitespace-nowrap text-slate-500">
                                        Obat Tanaman &amp; Pupuk
                                    </span>
                                </div>
                            </Link>
                        </div>

                        {/* Zone 2: Desktop Navigation Links */}
                        <nav className="hidden items-center gap-1 text-sm font-medium text-slate-600 lg:flex">
                            {mode === 'admin' ? (
                                <>
                                    <Link
                                        href={dashboard()}
                                        prefetch
                                        className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 whitespace-nowrap transition-colors ${
                                            isDashboard
                                                ? 'bg-emerald-50 font-semibold text-emerald-800'
                                                : 'hover:bg-slate-100 hover:text-slate-900'
                                        }`}
                                    >
                                        <LayoutDashboard className="h-4 w-4 text-emerald-700" />
                                        <span>Ringkasan</span>
                                    </Link>

                                    <Link
                                        href={inventory.index()}
                                        prefetch
                                        className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 whitespace-nowrap transition-colors ${
                                            isInventory
                                                ? 'bg-emerald-50 font-semibold text-emerald-800'
                                                : 'hover:bg-slate-100 hover:text-slate-900'
                                        }`}
                                    >
                                        <Package className="h-4 w-4 text-emerald-700" />
                                        <span>Stok &amp; Harga</span>
                                        {lowStockCount > 0 && (
                                            <span className="ml-1 rounded bg-amber-100 px-1.5 py-0.5 font-mono text-[11px] font-bold text-amber-800">
                                                {lowStockCount}
                                            </span>
                                        )}
                                    </Link>

                                    <Link
                                        href={pos.index()}
                                        prefetch
                                        className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 whitespace-nowrap transition-colors ${
                                            isPos
                                                ? 'bg-emerald-50 font-semibold text-emerald-800'
                                                : 'hover:bg-slate-100 hover:text-slate-900'
                                        }`}
                                    >
                                        <ShoppingCart className="h-4 w-4 text-emerald-700" />
                                        <span>Kasir &amp; Bon</span>
                                    </Link>

                                    <Link
                                        href={debts.index()}
                                        prefetch
                                        className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 whitespace-nowrap transition-colors ${
                                            isDebts
                                                ? 'bg-emerald-50 font-semibold text-emerald-800'
                                                : 'hover:bg-slate-100 hover:text-slate-900'
                                        }`}
                                    >
                                        <BookOpen className="h-4 w-4 text-emerald-700" />
                                        <span>Buku Utang</span>
                                        {unpaidDebtCount > 0 && (
                                            <span className="ml-1 rounded bg-rose-100 px-1.5 py-0.5 font-mono text-[11px] font-bold text-rose-800">
                                                {unpaidDebtCount}
                                            </span>
                                        )}
                                    </Link>

                                    <Link
                                        href={advisories.index()}
                                        prefetch
                                        className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 whitespace-nowrap transition-colors ${
                                            isAdvisories
                                                ? 'bg-emerald-50 font-semibold text-emerald-800'
                                                : 'hover:bg-slate-100 hover:text-slate-900'
                                        }`}
                                    >
                                        <Sparkles className="h-4 w-4 text-emerald-700" />
                                        <span>Solusi Hama</span>
                                    </Link>
                                </>
                            ) : (
                                <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-500">
                                    Katalog Publik untuk Petani Cikajang &amp;
                                    Sekitarnya
                                </span>
                            )}
                        </nav>

                        {/* Zone 3: Primary Action & Mode Switcher */}
                        <div className="flex shrink-0 items-center gap-2">
                            {mode === 'admin' ? (
                                <>
                                    <Link
                                        href={home()}
                                        className="flex min-h-[40px] shrink-0 touch-manipulation items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-2 text-xs font-medium whitespace-nowrap text-slate-700 transition-colors hover:bg-slate-200"
                                        title="Buka tampilan katalog web untuk petani"
                                    >
                                        <ExternalLink className="h-3.5 w-3.5 text-slate-500" />
                                        <span className="hidden sm:inline">
                                            Katalog Petani
                                        </span>
                                    </Link>

                                    <Link
                                        href={pos.index()}
                                        className="flex min-h-[40px] shrink-0 touch-manipulation items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold whitespace-nowrap text-white shadow-xs transition-colors hover:bg-emerald-800 active:bg-emerald-900"
                                    >
                                        <ShoppingCart className="h-3.5 w-3.5" />
                                        <span>Transaksi Kasir</span>
                                    </Link>

                                    {auth.user && (
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <button
                                                    type="button"
                                                    className="flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                                                    title={auth.user.name}
                                                >
                                                    <Avatar className="h-6 w-6 rounded-full">
                                                        <AvatarFallback className="bg-emerald-100 text-[10px] font-bold text-emerald-800">
                                                            {getInitials(
                                                                auth.user.name,
                                                            )}
                                                        </AvatarFallback>
                                                    </Avatar>
                                                    <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                                                </button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent
                                                className="w-56"
                                                align="end"
                                            >
                                                <UserMenuContent
                                                    user={auth.user}
                                                />
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    )}
                                </>
                            ) : (
                                <Link
                                    href={auth.user ? dashboard() : login()}
                                    className="flex min-h-[40px] shrink-0 touch-manipulation items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold whitespace-nowrap text-white shadow-xs transition-colors hover:bg-slate-800 active:bg-black"
                                >
                                    <Store className="h-3.5 w-3.5" />
                                    <span>Masuk Kasir Toko</span>
                                </Link>
                            )}
                        </div>
                    </div>

                    {/* Tablet Tab Bar (sm to md) */}
                    {mode === 'admin' && (
                        <div className="no-scrollbar hidden items-center gap-1.5 overflow-x-auto border-t border-slate-100 py-2.5 text-xs sm:flex lg:hidden">
                            <Link
                                href={dashboard()}
                                className={`rounded-md px-3 py-1.5 font-medium whitespace-nowrap transition-colors ${
                                    isDashboard
                                        ? 'bg-emerald-700 font-semibold text-white'
                                        : 'text-slate-600 hover:bg-slate-100'
                                }`}
                            >
                                Ringkasan
                            </Link>
                            <Link
                                href={inventory.index()}
                                className={`flex items-center gap-1 rounded-md px-3 py-1.5 font-medium whitespace-nowrap transition-colors ${
                                    isInventory
                                        ? 'bg-emerald-700 font-semibold text-white'
                                        : 'text-slate-600 hover:bg-slate-100'
                                }`}
                            >
                                <span>Stok &amp; Harga</span>
                                {lowStockCount > 0 && (
                                    <span className="rounded bg-amber-400 px-1 py-0.5 text-[10px] font-bold text-amber-950">
                                        {lowStockCount}
                                    </span>
                                )}
                            </Link>
                            <Link
                                href={pos.index()}
                                className={`rounded-md px-3 py-1.5 font-medium whitespace-nowrap transition-colors ${
                                    isPos
                                        ? 'bg-emerald-700 font-semibold text-white'
                                        : 'text-slate-600 hover:bg-slate-100'
                                }`}
                            >
                                Kasir &amp; Bon
                            </Link>
                            <Link
                                href={debts.index()}
                                className={`flex items-center gap-1 rounded-md px-3 py-1.5 font-medium whitespace-nowrap transition-colors ${
                                    isDebts
                                        ? 'bg-emerald-700 font-semibold text-white'
                                        : 'text-slate-600 hover:bg-slate-100'
                                }`}
                            >
                                <span>Buku Utang</span>
                                {unpaidDebtCount > 0 && (
                                    <span className="rounded bg-rose-400 px-1 py-0.5 text-[10px] font-bold text-rose-950">
                                        {unpaidDebtCount}
                                    </span>
                                )}
                            </Link>
                            <Link
                                href={advisories.index()}
                                className={`rounded-md px-3 py-1.5 font-medium whitespace-nowrap transition-colors ${
                                    isAdvisories
                                        ? 'bg-emerald-700 font-semibold text-white'
                                        : 'text-slate-600 hover:bg-slate-100'
                                }`}
                            >
                                Solusi Hama
                            </Link>
                        </div>
                    )}
                </div>
            </header>

            {/* Mobile Bottom Navigation Bar */}
            {mode === 'admin' ? (
                <nav className="no-print safe-bottom fixed right-0 bottom-0 left-0 z-40 border-t border-slate-200 bg-white/95 px-2 py-1.5 shadow-lg backdrop-blur-md sm:hidden">
                    <div className="grid grid-cols-5 gap-1">
                        <Link
                            href={dashboard()}
                            className={`flex touch-manipulation flex-col items-center justify-center rounded-lg py-1 transition-colors ${
                                isDashboard
                                    ? 'font-bold text-emerald-700'
                                    : 'text-slate-500 hover:text-slate-800'
                            }`}
                        >
                            <LayoutDashboard className="h-5 w-5" />
                            <span className="mt-0.5 text-[10px] leading-tight">
                                Ringkasan
                            </span>
                        </Link>

                        <Link
                            href={inventory.index()}
                            className={`relative flex touch-manipulation flex-col items-center justify-center rounded-lg py-1 transition-colors ${
                                isInventory
                                    ? 'font-bold text-emerald-700'
                                    : 'text-slate-500 hover:text-slate-800'
                            }`}
                        >
                            <Package className="h-5 w-5" />
                            <span className="mt-0.5 text-[10px] leading-tight">
                                Stok
                            </span>
                            {lowStockCount > 0 && (
                                <span className="absolute top-0.5 right-3 flex h-4 w-4 items-center justify-center rounded-full bg-amber-500 font-mono text-[9px] font-bold text-white">
                                    {lowStockCount}
                                </span>
                            )}
                        </Link>

                        <Link
                            href={pos.index()}
                            className={`flex touch-manipulation flex-col items-center justify-center rounded-lg py-1 transition-colors ${
                                isPos
                                    ? 'font-bold text-emerald-700'
                                    : 'text-slate-500 hover:text-slate-800'
                            }`}
                        >
                            <div className="-mt-2 flex h-8 w-8 items-center justify-center rounded-full bg-emerald-700 text-white shadow-md">
                                <ShoppingCart className="h-4 w-4" />
                            </div>
                            <span className="mt-0.5 text-[10px] leading-tight font-semibold">
                                Kasir
                            </span>
                        </Link>

                        <Link
                            href={debts.index()}
                            className={`relative flex touch-manipulation flex-col items-center justify-center rounded-lg py-1 transition-colors ${
                                isDebts
                                    ? 'font-bold text-emerald-700'
                                    : 'text-slate-500 hover:text-slate-800'
                            }`}
                        >
                            <BookOpen className="h-5 w-5" />
                            <span className="mt-0.5 text-[10px] leading-tight">
                                Utang
                            </span>
                            {unpaidDebtCount > 0 && (
                                <span className="absolute top-0.5 right-3 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 font-mono text-[9px] font-bold text-white">
                                    {unpaidDebtCount}
                                </span>
                            )}
                        </Link>

                        <Link
                            href={advisories.index()}
                            className={`flex touch-manipulation flex-col items-center justify-center rounded-lg py-1 transition-colors ${
                                isAdvisories
                                    ? 'font-bold text-emerald-700'
                                    : 'text-slate-500 hover:text-slate-800'
                            }`}
                        >
                            <Sparkles className="h-5 w-5" />
                            <span className="mt-0.5 text-[10px] leading-tight">
                                Hama
                            </span>
                        </Link>
                    </div>
                </nav>
            ) : (
                <div className="no-print fixed right-0 bottom-0 left-0 z-40 flex items-center justify-between border-t border-slate-200 bg-white/95 px-4 py-2.5 shadow-lg backdrop-blur-md sm:hidden">
                    <span className="text-xs font-medium text-slate-600">
                        Katalog Petani Ikhsan Tani
                    </span>
                    <Link
                        href={auth.user ? dashboard() : login()}
                        className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white shadow-xs"
                    >
                        Masuk Kasir
                    </Link>
                </div>
            )}
        </>
    );
}
