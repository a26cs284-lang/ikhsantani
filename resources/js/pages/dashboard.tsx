import { Head, Link, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowUpRight,
    BookOpen,
    CheckCircle2,
    ChevronDown,
    Clock,
    Layers,
    MapPin,
    MessageCircle,
    Package,
    Plus,
    ShoppingCart,
    Sparkles,
    TrendingUp,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { buildWhatsAppUrl, formatRupiah } from '@/lib/format';
import advisories from '@/routes/advisories';
import debts from '@/routes/debts';
import inventory from '@/routes/inventory';
import pos from '@/routes/pos';
import type { DebtRecord, Product, Transaction } from '@/types';

type DashboardStats = {
    totalStockValue: number;
    totalSellingValue: number;
    potentialProfit: number;
    productCount: number;
    todayRevenue: number;
    todayTransactionsCount: number;
    lowStockCount: number;
    outOfStockCount: number;
    activeDebtsCount: number;
    totalRemainingDebt: number;
};

type CategoryBreakdownItem = {
    category: string;
    count: number;
    totalUnits: number;
};

type DashboardProps = {
    stats: DashboardStats;
    lowStockProducts: Product[];
    categoryBreakdown: CategoryBreakdownItem[];
    recentTransactions: Transaction[];
    upcomingDebts: DebtRecord[];
};

type StockFilter = 'all' | 'out' | 'low';
type StockValueView = 'cost' | 'selling';
type CategoryMetricView = 'units' | 'count';

function getIndonesianGreeting(): string {
    const hour = new Date().getHours();

    if (hour < 11) {
        return 'Selamat Pagi';
    }
    if (hour < 15) {
        return 'Selamat Siang';
    }
    if (hour < 18) {
        return 'Selamat Sore';
    }

    return 'Selamat Malam';
}

function getTodayIsoDate(): string {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
}

export default function Dashboard({
    stats,
    lowStockProducts,
    categoryBreakdown,
    recentTransactions,
    upcomingDebts,
}: DashboardProps) {
    const { auth, store } = usePage().props;

    const [stockValueView, setStockValueView] =
        useState<StockValueView>('cost');
    const [stockFilter, setStockFilter] = useState<StockFilter>('all');
    const [expandedProductId, setExpandedProductId] = useState<number | null>(
        null,
    );
    const [categoryMetric, setCategoryMetric] =
        useState<CategoryMetricView>('units');
    const [expandedTrxId, setExpandedTrxId] = useState<number | null>(null);

    const greeting = useMemo(() => getIndonesianGreeting(), []);
    const todayIso = useMemo(() => getTodayIsoDate(), []);

    const healthyStockPct = useMemo(() => {
        if (stats.productCount <= 0) {
            return 100;
        }

        return Math.max(
            0,
            Math.min(
                100,
                Math.round(
                    ((stats.productCount - stats.lowStockCount) /
                        stats.productCount) *
                        100,
                ),
            ),
        );
    }, [stats.productCount, stats.lowStockCount]);

    const marginPct = useMemo(() => {
        if (stats.totalStockValue <= 0) {
            return 0;
        }

        return Math.round(
            (stats.potentialProfit / stats.totalStockValue) * 100,
        );
    }, [stats.potentialProfit, stats.totalStockValue]);

    const averageOrderValue = useMemo(() => {
        if (stats.todayTransactionsCount <= 0) {
            return 0;
        }

        return Math.round(stats.todayRevenue / stats.todayTransactionsCount);
    }, [stats.todayRevenue, stats.todayTransactionsCount]);

    const outOfStockItemsCount = useMemo(
        () => lowStockProducts.filter((product) => product.stock === 0).length,
        [lowStockProducts],
    );

    const lowOnlyItemsCount = useMemo(
        () => lowStockProducts.filter((product) => product.stock > 0).length,
        [lowStockProducts],
    );

    const filteredLowStock = useMemo(() => {
        if (stockFilter === 'out') {
            return lowStockProducts.filter((product) => product.stock === 0);
        }
        if (stockFilter === 'low') {
            return lowStockProducts.filter((product) => product.stock > 0);
        }

        return lowStockProducts;
    }, [lowStockProducts, stockFilter]);

    const totalCategoryUnits = useMemo(
        () => categoryBreakdown.reduce((sum, item) => sum + item.totalUnits, 0),
        [categoryBreakdown],
    );

    const totalCategoryProducts = useMemo(
        () => categoryBreakdown.reduce((sum, item) => sum + item.count, 0),
        [categoryBreakdown],
    );

    const sortedCategories = useMemo(
        () =>
            [...categoryBreakdown].sort((a, b) =>
                categoryMetric === 'units'
                    ? b.totalUnits - a.totalUnits
                    : b.count - a.count,
            ),
        [categoryBreakdown, categoryMetric],
    );

    const buildDebtReminderHref = (debt: DebtRecord): string => {
        const dueDateText = debt.dueDate
            ? ` dengan perkiraan tempo ${debt.dueDate}`
            : '';
        const message = `Sampurasun Bapak/Ibu ${debt.customerName}.\n\nKami dari ${store.name} (${store.owner_name}). Mengingatkan catatan bon sarana pertanian no. nota ${debt.invoiceNumber} masih ada sisa sebesar *${formatRupiah(debt.remainingAmount)}*${dueDateText}.\n\nJika panen sudah selesai dan hendak melunasi di toko, hatur nuhun pisan. Semoga hasil panen berkah dan lancar.`;

        return buildWhatsAppUrl(debt.customerPhone, message);
    };

    const cardSurfaceClass =
        'relative overflow-hidden rounded-2xl border border-[#E5DFD2] bg-white/95 shadow-[0_18px_45px_-18px_rgba(15,23,20,0.08)] backdrop-blur-xl transition-all duration-200 dark:border-white/10 dark:bg-[#111715]/92 dark:shadow-[0_20px_50px_-15px_rgba(0,0,0,0.6)]';

    return (
        <div className="space-y-6">
            <Head title="Ringkasan Operasional" />

            {/* Signature Luxury Store Hero Banner */}
            <section className="relative overflow-hidden rounded-2xl border border-[#C8A96A]/25 bg-[#0B1B15] p-5 text-[#FAF7F0] shadow-[0_24px_60px_-18px_rgba(11,27,21,0.55)] sm:p-7">
                {/* Architectural grid & atmospheric glow matching login panel */}
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 overflow-hidden"
                >
                    <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.035)_1px,transparent_1px)] bg-[size:48px_48px]" />
                    <div className="absolute -top-24 -left-24 h-80 w-80 rounded-full bg-[#1D5B45]/45 blur-[100px]" />
                    <div className="absolute right-[-60px] bottom-[-60px] h-80 w-80 rounded-full bg-[#C8A96A]/20 blur-[110px]" />
                    <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#C8A96A]/75 to-transparent" />
                </div>

                <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
                    <div className="space-y-2.5">
                        <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-[#C8A96A]/30 bg-[#C8A96A]/10 px-3 py-1 text-[10px] font-medium tracking-[0.16em] text-[#E6CE97] uppercase backdrop-blur-sm">
                            <span className="relative flex size-1.5">
                                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
                                <span className="relative inline-flex size-1.5 rounded-full bg-emerald-400" />
                            </span>
                            <span>{greeting}</span>
                            <span aria-hidden="true">·</span>
                            <span>Cikajang, Garut</span>
                        </div>

                        <div>
                            <h1 className="text-2xl font-bold tracking-tight text-[#FAF7F0] sm:text-3xl">
                                {store.name}
                            </h1>
                            <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#B6C2BC] sm:text-sm">
                                <span>
                                    Halo,{' '}
                                    <strong className="font-semibold text-[#F5F2EB]">
                                        {auth.user?.name ?? store.owner_name}
                                    </strong>
                                </span>
                                <span
                                    aria-hidden="true"
                                    className="text-white/25"
                                >
                                    ·
                                </span>
                                <span className="inline-flex items-center gap-1">
                                    <MapPin className="h-3.5 w-3.5 shrink-0 text-[#E5C98E]" />
                                    <span>{store.address}</span>
                                </span>
                            </p>
                        </div>
                    </div>

                    {/* Primary Luxury Action Group */}
                    <div className="grid w-full grid-cols-2 gap-2.5 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
                        <Link
                            href={pos.index()}
                            className="group col-span-2 flex min-h-[44px] touch-manipulation items-center justify-center gap-2 rounded-xl border border-[#DFC180]/35 bg-gradient-to-b from-[#E1C382] to-[#C49F57] px-4 py-2.5 text-xs font-semibold whitespace-nowrap text-[#0C1410] shadow-[0_10px_26px_-8px_rgba(212,178,110,0.45),inset_0_1px_0_rgba(255,255,255,0.4)] transition-all hover:from-[#E9CE93] hover:to-[#CEAA63] active:scale-[0.99] sm:col-span-1 sm:min-h-[42px]"
                        >
                            <ShoppingCart className="h-4 w-4" />
                            <span>Buka Kasir Penjualan</span>
                        </Link>

                        <Link
                            href={inventory.index()}
                            className="flex min-h-[42px] touch-manipulation items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-3.5 py-2.5 text-xs font-medium whitespace-nowrap text-[#F5F2EB] backdrop-blur-md transition-colors hover:border-[#C8A96A]/40 hover:bg-white/[0.1]"
                        >
                            <Plus className="h-3.5 w-3.5 text-[#E5C98E]" />
                            <span>Kelola Stok</span>
                        </Link>

                        <Link
                            href={advisories.index()}
                            className="flex min-h-[42px] touch-manipulation items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-3.5 py-2.5 text-xs font-medium whitespace-nowrap text-[#E5C98E] backdrop-blur-md transition-colors hover:border-[#C8A96A]/45 hover:bg-white/[0.1]"
                        >
                            <Sparkles className="h-3.5 w-3.5" />
                            <span>Solusi Hama</span>
                        </Link>
                    </div>
                </div>

                {/* Quick Operational Strip */}
                <div className="relative z-10 mt-5 grid grid-cols-1 gap-2.5 border-t border-white/10 pt-4 text-xs text-[#B6C2BC] sm:grid-cols-3">
                    <div className="flex items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.035] px-3 py-2">
                        <Clock className="h-3.5 w-3.5 shrink-0 text-[#E5C98E]" />
                        <span className="truncate">{store.business_hours}</span>
                    </div>

                    <div className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.07] bg-white/[0.035] px-3 py-2">
                        <span className="text-[#9BA9A2]">
                            Nilai Jual Etalase:
                        </span>
                        <span className="font-mono font-semibold text-[#FAF7F0] tabular-nums">
                            {formatRupiah(stats.totalSellingValue)}
                        </span>
                    </div>

                    <Link
                        href={
                            stats.lowStockCount > 0
                                ? inventory.index({ query: { low_stock: 1 } })
                                : inventory.index()
                        }
                        className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.07] bg-white/[0.035] px-3 py-2 transition-colors hover:border-[#C8A96A]/35 hover:bg-white/[0.07]"
                    >
                        <span className="text-[#9BA9A2]">Status Rak Toko:</span>
                        {stats.lowStockCount > 0 ? (
                            <span className="inline-flex items-center gap-1 font-semibold text-amber-300">
                                <AlertTriangle className="h-3.5 w-3.5" />
                                <span>{stats.lowStockCount} Perlu Restok</span>
                            </span>
                        ) : (
                            <span className="inline-flex items-center gap-1 font-semibold text-emerald-300">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                <span>Semua Stok Aman</span>
                            </span>
                        )}
                    </Link>
                </div>
            </section>

            {/* Interactive Luxury KPI Grid */}
            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {/* KPI 1: Nilai Aset & Margin (Interactive Modal vs Nilai Jual Toggle) */}
                <div
                    className={`${cardSurfaceClass} p-5 hover:-translate-y-0.5 hover:border-[#C8A96A]/55 dark:hover:border-[#C8A96A]/35`}
                >
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#C8A96A]/65 to-transparent"
                    />
                    <div className="mb-3 flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#626A65] dark:text-[#9BA9A2]">
                            Nilai Aset Stok
                        </span>
                        <div className="inline-flex rounded-lg border border-[#E5DFD2] bg-[#F7F4EE] p-0.5 text-[11px] font-semibold dark:border-white/10 dark:bg-white/[0.04]">
                            <button
                                type="button"
                                onClick={() => setStockValueView('cost')}
                                className={`min-h-[30px] touch-manipulation rounded-md px-2.5 py-1 transition-colors sm:min-h-0 sm:py-0.5 ${
                                    stockValueView === 'cost'
                                        ? 'bg-[#0B1B15] text-[#FAF7F0] dark:bg-[#C8A96A]/25 dark:text-[#E8D2A0]'
                                        : 'text-[#626A65] hover:text-[#111815] dark:text-[#9BA9A2]'
                                }`}
                            >
                                Modal
                            </button>
                            <button
                                type="button"
                                onClick={() => setStockValueView('selling')}
                                className={`min-h-[30px] touch-manipulation rounded-md px-2.5 py-1 transition-colors sm:min-h-0 sm:py-0.5 ${
                                    stockValueView === 'selling'
                                        ? 'bg-[#0B1B15] text-[#FAF7F0] dark:bg-[#C8A96A]/25 dark:text-[#E8D2A0]'
                                        : 'text-[#626A65] hover:text-[#111815] dark:text-[#9BA9A2]'
                                }`}
                            >
                                Jual
                            </button>
                        </div>
                    </div>

                    <div className="font-mono text-2xl font-bold tracking-tight text-[#111815] tabular-nums dark:text-[#FAF7F0]">
                        {formatRupiah(
                            stockValueView === 'cost'
                                ? stats.totalStockValue
                                : stats.totalSellingValue,
                        )}
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#EFEAE0] pt-2.5 text-xs dark:border-white/10">
                        <span className="text-[#626A65] dark:text-[#9BA9A2]">
                            {stats.productCount} Jenis Produk
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2 py-0.5 font-medium text-[#0F3327] dark:bg-emerald-400/15 dark:text-emerald-300">
                            Margin +{marginPct}%
                        </span>
                    </div>
                </div>

                {/* KPI 2: Omzet Hari Ini */}
                <div
                    className={`${cardSurfaceClass} p-5 hover:-translate-y-0.5 hover:border-[#C8A96A]/55 dark:hover:border-[#C8A96A]/35`}
                >
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-emerald-600/60 to-transparent dark:via-emerald-400/50"
                    />
                    <div className="mb-3 flex items-center justify-between">
                        <span className="text-xs font-semibold text-[#626A65] dark:text-[#9BA9A2]">
                            Omzet Transaksi Hari Ini
                        </span>
                        <div className="flex size-7 items-center justify-center rounded-lg border border-emerald-700/15 bg-emerald-700/10 text-[#0F3327] dark:border-emerald-400/20 dark:bg-emerald-400/10 dark:text-emerald-300">
                            <TrendingUp className="h-3.5 w-3.5" />
                        </div>
                    </div>

                    <div className="font-mono text-2xl font-bold tracking-tight text-[#111815] tabular-nums dark:text-[#FAF7F0]">
                        {formatRupiah(stats.todayRevenue)}
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#EFEAE0] pt-2.5 text-xs dark:border-white/10">
                        <span className="text-[#626A65] dark:text-[#9BA9A2]">
                            {stats.todayTransactionsCount} Nota · Rata-rata{' '}
                            <span className="font-mono font-medium text-[#111815] dark:text-[#F5F2EB]">
                                {formatRupiah(averageOrderValue)}
                            </span>
                        </span>
                        <Link
                            href={pos.index()}
                            className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-[#0F3327] hover:underline dark:text-[#E5C98E]"
                        >
                            <span>Kasir</span>
                            <ArrowUpRight className="h-3 w-3" />
                        </Link>
                    </div>
                </div>

                {/* KPI 3: Kesehatan Stok */}
                <div
                    className={`${cardSurfaceClass} p-5 hover:-translate-y-0.5 hover:border-[#C8A96A]/55 dark:hover:border-[#C8A96A]/35`}
                >
                    <div
                        aria-hidden="true"
                        className={`pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent to-transparent ${
                            stats.lowStockCount > 0
                                ? 'via-amber-500/75'
                                : 'via-emerald-500/70'
                        }`}
                    />
                    <div className="mb-3 flex items-center justify-between">
                        <span className="text-xs font-semibold text-[#626A65] dark:text-[#9BA9A2]">
                            Peringatan Stok Menipis
                        </span>
                        <div
                            className={`flex size-7 items-center justify-center rounded-lg border ${
                                stats.lowStockCount > 0
                                    ? 'border-amber-500/25 bg-amber-500/12 text-amber-700 dark:text-amber-300'
                                    : 'border-emerald-500/25 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                            }`}
                        >
                            <AlertTriangle className="h-3.5 w-3.5" />
                        </div>
                    </div>

                    <div className="flex items-baseline justify-between gap-2">
                        <div className="flex items-baseline gap-2">
                            <span className="font-mono text-2xl font-bold text-[#111815] tabular-nums dark:text-[#FAF7F0]">
                                {stats.lowStockCount}
                            </span>
                            <span className="text-xs text-[#626A65] dark:text-[#9BA9A2]">
                                item di bawah batas
                            </span>
                        </div>
                        <span className="font-mono text-[11px] font-semibold text-[#626A65] dark:text-[#9BA9A2]">
                            {healthyStockPct}% aman
                        </span>
                    </div>

                    {/* Visual Stock Health Progress Bar */}
                    <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#EFEAE0] dark:bg-white/10">
                        <div
                            className={`h-full rounded-full transition-all duration-500 ${
                                healthyStockPct >= 85
                                    ? 'bg-emerald-600 dark:bg-emerald-400'
                                    : healthyStockPct >= 60
                                      ? 'bg-amber-500'
                                      : 'bg-rose-500'
                            }`}
                            style={{ width: `${healthyStockPct}%` }}
                        />
                    </div>

                    <div className="mt-2.5 flex items-center justify-between text-xs">
                        <span className="font-medium text-rose-700 dark:text-rose-300">
                            {stats.outOfStockCount} Habis Total
                        </span>
                        {stats.lowStockCount > 0 ? (
                            <Link
                                href={inventory.index({
                                    query: { low_stock: 1 },
                                })}
                                className="inline-flex items-center gap-0.5 font-semibold text-[#7A6234] underline underline-offset-2 hover:text-[#111815] dark:text-[#E5C98E] dark:hover:text-white"
                            >
                                <span>Lihat Daftar Kritis</span>
                                <ArrowUpRight className="h-3 w-3" />
                            </Link>
                        ) : (
                            <span className="font-medium text-emerald-700 dark:text-emerald-300">
                                Terkendali
                            </span>
                        )}
                    </div>
                </div>

                {/* KPI 4: Total Bon Tempo (Piutang) */}
                <div
                    className={`${cardSurfaceClass} p-5 hover:-translate-y-0.5 hover:border-[#C8A96A]/55 dark:hover:border-[#C8A96A]/35`}
                >
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#C8A96A]/75 to-transparent"
                    />
                    <div className="mb-3 flex items-center justify-between">
                        <span className="text-xs font-semibold text-[#626A65] dark:text-[#9BA9A2]">
                            Total Bon Tempo (Piutang)
                        </span>
                        <div className="flex size-7 items-center justify-center rounded-lg border border-[#C8A96A]/30 bg-[#C8A96A]/12 text-[#7A6234] dark:text-[#E5C98E]">
                            <BookOpen className="h-3.5 w-3.5" />
                        </div>
                    </div>

                    <div className="font-mono text-2xl font-bold tracking-tight text-[#111815] tabular-nums dark:text-[#FAF7F0]">
                        {formatRupiah(stats.totalRemainingDebt)}
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#EFEAE0] pt-2.5 text-xs dark:border-white/10">
                        <span className="text-[#626A65] dark:text-[#9BA9A2]">
                            {stats.activeDebtsCount} Petani Belum Lunas
                        </span>
                        <Link
                            href={debts.index()}
                            className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-[#0F3327] hover:underline dark:text-[#E5C98E]"
                        >
                            <span>Buka Buku Bon</span>
                            <ArrowUpRight className="h-3 w-3" />
                        </Link>
                    </div>
                </div>
            </section>

            {/* Main Interactive Two-Column Operational Workspace */}
            <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                {/* Left Column */}
                <div className="space-y-6 lg:col-span-7 xl:col-span-8">
                    {/* Panel 1: Prioritas Kulakan (Stok Menipis) with Filter Tabs & Expandable Inspection */}
                    <div className={`${cardSurfaceClass} p-5 sm:p-6`}>
                        <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#C8A96A]/65 to-transparent"
                        />

                        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                            <div>
                                <div className="mb-1 inline-flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.16em] text-[#7A6234] uppercase dark:text-[#E5C98E]">
                                    <Package className="h-3 w-3" />
                                    <span>Prioritas Kulakan</span>
                                </div>
                                <h2 className="text-base font-bold text-[#111815] sm:text-lg dark:text-[#FAF7F0]">
                                    Perhatian Stok Menipis
                                </h2>
                                <p className="text-xs text-[#626A65] dark:text-[#9BA9A2]">
                                    Ketuk baris produk untuk melihat bahan
                                    aktif, sasaran hama, dan estimasi margin.
                                </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                                {lowStockProducts.length > 0 && (
                                    <div className="no-scrollbar inline-flex max-w-full overflow-x-auto rounded-xl border border-[#E5DFD2] bg-[#F7F4EE] p-0.5 text-[11px] font-medium dark:border-white/10 dark:bg-white/[0.04]">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setStockFilter('all')
                                            }
                                            className={`min-h-[34px] touch-manipulation rounded-lg px-2.5 py-1.5 whitespace-nowrap transition-colors sm:min-h-0 sm:py-1 ${
                                                stockFilter === 'all'
                                                    ? 'bg-[#0B1B15] font-semibold text-[#FAF7F0] dark:bg-[#C8A96A]/25 dark:text-[#E8D2A0]'
                                                    : 'text-[#626A65] hover:text-[#111815] dark:text-[#9BA9A2]'
                                            }`}
                                        >
                                            Semua ({lowStockProducts.length})
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setStockFilter('out')
                                            }
                                            className={`min-h-[34px] touch-manipulation rounded-lg px-2.5 py-1.5 whitespace-nowrap transition-colors sm:min-h-0 sm:py-1 ${
                                                stockFilter === 'out'
                                                    ? 'bg-rose-600 font-semibold text-white'
                                                    : 'text-[#626A65] hover:text-[#111815] dark:text-[#9BA9A2]'
                                            }`}
                                        >
                                            Habis ({outOfStockItemsCount})
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setStockFilter('low')
                                            }
                                            className={`min-h-[34px] touch-manipulation rounded-lg px-2.5 py-1.5 whitespace-nowrap transition-colors sm:min-h-0 sm:py-1 ${
                                                stockFilter === 'low'
                                                    ? 'bg-amber-600 font-semibold text-white'
                                                    : 'text-[#626A65] hover:text-[#111815] dark:text-[#9BA9A2]'
                                            }`}
                                        >
                                            Menipis ({lowOnlyItemsCount})
                                        </button>
                                    </div>
                                )}

                                <Link
                                    href={inventory.index()}
                                    className="inline-flex min-h-[34px] items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#0F3327] transition-colors hover:bg-[#0F3327]/8 sm:min-h-0 sm:py-1 dark:text-[#E5C98E] dark:hover:bg-white/[0.05]"
                                >
                                    <span>Semua Produk</span>
                                    <ArrowUpRight className="h-3.5 w-3.5" />
                                </Link>
                            </div>
                        </div>

                        {lowStockProducts.length === 0 ? (
                            <div className="rounded-xl border border-[#E5DFD2] bg-[#FAF7F1] py-10 text-center dark:border-white/10 dark:bg-white/[0.03]">
                                <CheckCircle2 className="mx-auto mb-2.5 h-8 w-8 text-emerald-600 dark:text-emerald-400" />
                                <p className="text-sm font-semibold text-[#111815] dark:text-[#FAF7F0]">
                                    Semua stok obat dan pupuk dalam kondisi aman
                                </p>
                                <p className="mt-1 text-xs text-[#626A65] dark:text-[#9BA9A2]">
                                    Tidak ada item yang berada di bawah batas
                                    stok minimum.
                                </p>
                            </div>
                        ) : filteredLowStock.length === 0 ? (
                            <div className="rounded-xl border border-[#E5DFD2] bg-[#FAF7F1] py-8 text-center dark:border-white/10 dark:bg-white/[0.03]">
                                <p className="text-xs font-medium text-[#626A65] dark:text-[#9BA9A2]">
                                    Tidak ada item pada kategori filter ini.
                                </p>
                                <button
                                    type="button"
                                    onClick={() => setStockFilter('all')}
                                    className="mt-2 text-xs font-semibold text-[#0F3327] underline underline-offset-2 dark:text-[#E5C98E]"
                                >
                                    Tampilkan semua item prioritas
                                </button>
                            </div>
                        ) : (
                            <div className="space-y-2.5">
                                {filteredLowStock.map((product) => {
                                    const isExpanded =
                                        expandedProductId === product.id;
                                    const ratioPct = Math.min(
                                        100,
                                        Math.round(
                                            (product.stock /
                                                Math.max(1, product.minStock)) *
                                                100,
                                        ),
                                    );
                                    const unitMargin =
                                        product.costPrice !== null
                                            ? product.sellingPrice -
                                              product.costPrice
                                            : null;

                                    return (
                                        <div
                                            key={product.id}
                                            className={`overflow-hidden rounded-xl border transition-all ${
                                                isExpanded
                                                    ? 'border-[#C8A96A]/50 bg-[#FAF7F1] dark:border-[#C8A96A]/35 dark:bg-white/[0.05]'
                                                    : 'border-[#EDE7DA] bg-[#FCFBF8]/70 hover:border-[#C8A96A]/40 dark:border-white/[0.08] dark:bg-white/[0.02] dark:hover:border-white/20'
                                            }`}
                                        >
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setExpandedProductId(
                                                        isExpanded
                                                            ? null
                                                            : product.id,
                                                    )
                                                }
                                                aria-expanded={isExpanded}
                                                className="flex w-full touch-manipulation flex-col gap-2.5 p-3.5 text-left sm:flex-row sm:items-center sm:justify-between sm:gap-3"
                                            >
                                                <div className="min-w-0 flex-1">
                                                    <div className="flex items-start justify-between gap-2">
                                                        <div className="flex min-w-0 flex-wrap items-center gap-1.5 sm:gap-2">
                                                            <span className="line-clamp-2 text-sm font-semibold text-[#111815] sm:truncate dark:text-[#FAF7F0]">
                                                                {product.name}
                                                            </span>
                                                            <span className="shrink-0 rounded bg-[#EFEAE0] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#4E5752] dark:bg-white/10 dark:text-[#B6C2BC]">
                                                                {product.sku}
                                                            </span>
                                                        </div>
                                                        <ChevronDown
                                                            className={`mt-0.5 h-4 w-4 shrink-0 text-[#737B75] transition-transform duration-200 sm:hidden dark:text-[#9BA9A2] ${
                                                                isExpanded
                                                                    ? 'rotate-180'
                                                                    : ''
                                                            }`}
                                                        />
                                                    </div>
                                                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#626A65] dark:text-[#9BA9A2]">
                                                        <span>
                                                            {product.category}
                                                        </span>
                                                        <span aria-hidden="true">
                                                            ·
                                                        </span>
                                                        <span>
                                                            {product.unit}
                                                        </span>
                                                    </div>
                                                </div>

                                                <div className="flex w-full items-center justify-between gap-3 sm:w-auto sm:shrink-0 sm:justify-end">
                                                    <div className="flex w-full flex-row-reverse items-center justify-between gap-3 sm:block sm:w-auto sm:text-right">
                                                        <div className="flex shrink-0 items-center justify-end gap-1.5">
                                                            <span
                                                                className={`rounded-md px-2 py-0.5 font-mono text-xs font-bold ${
                                                                    product.stock ===
                                                                    0
                                                                        ? 'bg-rose-500/15 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                                                                        : 'bg-amber-500/15 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                                                                }`}
                                                            >
                                                                {product.stock ===
                                                                0
                                                                    ? 'HABIS'
                                                                    : `Sisa ${product.stock}`}
                                                            </span>
                                                            <span className="font-mono text-[11px] text-[#737B75] dark:text-[#9BA9A2]">
                                                                / min{' '}
                                                                {
                                                                    product.minStock
                                                                }
                                                            </span>
                                                        </div>
                                                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#E5DFD2] sm:mt-1.5 sm:h-1 sm:w-24 sm:flex-none dark:bg-white/10">
                                                            <div
                                                                className={`h-full rounded-full ${
                                                                    product.stock ===
                                                                    0
                                                                        ? 'bg-rose-500'
                                                                        : 'bg-amber-500'
                                                                }`}
                                                                style={{
                                                                    width: `${ratioPct}%`,
                                                                }}
                                                            />
                                                        </div>
                                                    </div>

                                                    <ChevronDown
                                                        className={`hidden h-4 w-4 shrink-0 text-[#737B75] transition-transform duration-200 sm:block dark:text-[#9BA9A2] ${
                                                            isExpanded
                                                                ? 'rotate-180'
                                                                : ''
                                                        }`}
                                                    />
                                                </div>
                                            </button>

                                            {isExpanded && (
                                                <div className="space-y-2.5 border-t border-[#E5DFD2] px-3.5 py-3 text-xs dark:border-white/10">
                                                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                                                        <div className="rounded-lg border border-[#E5DFD2]/80 bg-white/80 p-2.5 dark:border-white/10 dark:bg-white/[0.03]">
                                                            <span className="block text-[10px] font-semibold tracking-wider text-[#737B75] uppercase dark:text-[#9BA9A2]">
                                                                Harga Modal
                                                                &amp; Jual
                                                            </span>
                                                            <div className="mt-1 font-mono font-semibold text-[#111815] dark:text-[#FAF7F0]">
                                                                {product.costPrice !==
                                                                null
                                                                    ? formatRupiah(
                                                                          product.costPrice,
                                                                      )
                                                                    : '-'}{' '}
                                                                →{' '}
                                                                {formatRupiah(
                                                                    product.sellingPrice,
                                                                )}
                                                            </div>
                                                            {unitMargin !==
                                                                null && (
                                                                <span className="mt-0.5 block text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                                                                    Margin{' '}
                                                                    {formatRupiah(
                                                                        unitMargin,
                                                                    )}
                                                                    /unit
                                                                    {product.isCostPriceEstimated
                                                                        ? ' (estimasi)'
                                                                        : ''}
                                                                </span>
                                                            )}
                                                        </div>

                                                        <div className="rounded-lg border border-[#E5DFD2]/80 bg-white/80 p-2.5 dark:border-white/10 dark:bg-white/[0.03]">
                                                            <span className="block text-[10px] font-semibold tracking-wider text-[#737B75] uppercase dark:text-[#9BA9A2]">
                                                                Bahan Aktif
                                                            </span>
                                                            <span className="mt-1 block font-medium text-[#111815] dark:text-[#F5F2EB]">
                                                                {product.activeIngredient ??
                                                                    'Belum dilengkapi'}
                                                            </span>
                                                        </div>

                                                        <div className="rounded-lg border border-[#E5DFD2]/80 bg-white/80 p-2.5 dark:border-white/10 dark:bg-white/[0.03]">
                                                            <span className="block text-[10px] font-semibold tracking-wider text-[#737B75] uppercase dark:text-[#9BA9A2]">
                                                                Sasaran Hama /
                                                                Kegunaan
                                                            </span>
                                                            <span className="mt-1 line-clamp-2 block text-[#4E5752] dark:text-[#B6C2BC]">
                                                                {product.targetPests ??
                                                                    'Belum dilengkapi'}
                                                            </span>
                                                        </div>
                                                    </div>

                                                    <div className="flex justify-end">
                                                        <Link
                                                            href={inventory.index(
                                                                {
                                                                    query: {
                                                                        low_stock: 1,
                                                                    },
                                                                },
                                                            )}
                                                            className="inline-flex items-center gap-1 rounded-lg bg-[#0B1B15] px-3 py-1.5 text-[11px] font-semibold text-[#FAF7F0] transition-colors hover:bg-[#164234] dark:bg-[#C8A96A]/20 dark:text-[#E8D2A0] dark:hover:bg-[#C8A96A]/30"
                                                        >
                                                            <span>
                                                                Update Stok di
                                                                Inventaris
                                                            </span>
                                                            <ArrowUpRight className="h-3 w-3" />
                                                        </Link>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    {/* Panel 2: Sebaran Sarana Pertanian with Interactive Metric Switch */}
                    <div className={`${cardSurfaceClass} p-5 sm:p-6`}>
                        <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#C8A96A]/65 to-transparent"
                        />

                        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                            <div>
                                <div className="mb-1 inline-flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.16em] text-[#7A6234] uppercase dark:text-[#E5C98E]">
                                    <Layers className="h-3 w-3" />
                                    <span>Komposisi Etalase</span>
                                </div>
                                <h2 className="text-base font-bold text-[#111815] sm:text-lg dark:text-[#FAF7F0]">
                                    Sebaran Sarana Pertanian
                                </h2>
                                <p className="text-xs text-[#626A65] dark:text-[#9BA9A2]">
                                    Proporsi stok obat hama, fungisida,
                                    herbisida, pupuk, dan ZPT.
                                </p>
                            </div>

                            <div className="inline-flex self-start rounded-xl border border-[#E5DFD2] bg-[#F7F4EE] p-0.5 text-[11px] font-medium dark:border-white/10 dark:bg-white/[0.04]">
                                <button
                                    type="button"
                                    onClick={() => setCategoryMetric('units')}
                                    className={`min-h-[34px] touch-manipulation rounded-lg px-3 py-1.5 transition-colors sm:min-h-0 sm:px-2.5 sm:py-1 ${
                                        categoryMetric === 'units'
                                            ? 'bg-[#0B1B15] font-semibold text-[#FAF7F0] dark:bg-[#C8A96A]/25 dark:text-[#E8D2A0]'
                                            : 'text-[#626A65] hover:text-[#111815] dark:text-[#9BA9A2]'
                                    }`}
                                >
                                    Total Unit
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setCategoryMetric('count')}
                                    className={`min-h-[34px] touch-manipulation rounded-lg px-3 py-1.5 transition-colors sm:min-h-0 sm:px-2.5 sm:py-1 ${
                                        categoryMetric === 'count'
                                            ? 'bg-[#0B1B15] font-semibold text-[#FAF7F0] dark:bg-[#C8A96A]/25 dark:text-[#E8D2A0]'
                                            : 'text-[#626A65] hover:text-[#111815] dark:text-[#9BA9A2]'
                                    }`}
                                >
                                    Jenis Produk
                                </button>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                            {sortedCategories.map((info) => {
                                const sharePct =
                                    categoryMetric === 'units'
                                        ? totalCategoryUnits > 0
                                            ? Math.round(
                                                  (info.totalUnits /
                                                      totalCategoryUnits) *
                                                      100,
                                              )
                                            : 0
                                        : totalCategoryProducts > 0
                                          ? Math.round(
                                                (info.count /
                                                    totalCategoryProducts) *
                                                    100,
                                            )
                                          : 0;

                                return (
                                    <Link
                                        key={info.category}
                                        href={inventory.index()}
                                        className="group rounded-xl border border-[#EDE7DA] bg-[#FCFBF8]/80 p-3.5 transition-all hover:border-[#C8A96A]/50 hover:bg-white dark:border-white/[0.08] dark:bg-white/[0.025] dark:hover:border-[#C8A96A]/35 dark:hover:bg-white/[0.05]"
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="truncate text-xs font-semibold text-[#2A322E] dark:text-[#F5F2EB]">
                                                {info.category}
                                            </span>
                                            <span className="font-mono text-[10px] font-semibold text-[#7A6234] dark:text-[#E5C98E]">
                                                {sharePct}%
                                            </span>
                                        </div>

                                        <div className="mt-2 flex items-baseline justify-between">
                                            <span className="font-mono text-lg font-bold text-[#111815] tabular-nums dark:text-[#FAF7F0]">
                                                {categoryMetric === 'units'
                                                    ? info.totalUnits
                                                    : info.count}{' '}
                                                <span className="text-[11px] font-normal text-[#626A65] dark:text-[#9BA9A2]">
                                                    {categoryMetric === 'units'
                                                        ? 'unit'
                                                        : 'item'}
                                                </span>
                                            </span>
                                            <span className="font-mono text-[11px] font-medium text-[#0F3327] dark:text-emerald-300">
                                                {categoryMetric === 'units'
                                                    ? `${info.count} item`
                                                    : `${info.totalUnits} unit`}
                                            </span>
                                        </div>

                                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#EFEAE0] dark:bg-white/10">
                                            <div
                                                className="h-full rounded-full bg-gradient-to-r from-[#164234] to-[#C8A96A] transition-all duration-500 dark:from-emerald-400 dark:to-[#E5C98E]"
                                                style={{
                                                    width: `${Math.max(6, sharePct)}%`,
                                                }}
                                            />
                                        </div>
                                    </Link>
                                );
                            })}
                        </div>
                    </div>
                </div>

                {/* Right Column */}
                <div className="space-y-6 lg:col-span-5 xl:col-span-4">
                    {/* Panel 3: Transaksi Kasir Terakhir */}
                    <div className={`${cardSurfaceClass} p-5 sm:p-6`}>
                        <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#C8A96A]/65 to-transparent"
                        />

                        <div className="mb-4 flex items-center justify-between gap-2">
                            <div>
                                <div className="mb-1 inline-flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.16em] text-[#7A6234] uppercase dark:text-[#E5C98E]">
                                    <ShoppingCart className="h-3 w-3" />
                                    <span>Aktivitas Kasir</span>
                                </div>
                                <h2 className="text-base font-bold text-[#111815] dark:text-[#FAF7F0]">
                                    Transaksi Terakhir
                                </h2>
                            </div>
                            <Link
                                href={pos.index()}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F3327] hover:underline dark:text-[#E5C98E]"
                            >
                                <span>Lihat Semua</span>
                                <ArrowUpRight className="h-3.5 w-3.5" />
                            </Link>
                        </div>

                        {recentTransactions.length === 0 ? (
                            <p className="rounded-xl border border-[#E5DFD2] bg-[#FAF7F1] py-8 text-center text-xs text-[#626A65] dark:border-white/10 dark:bg-white/[0.03] dark:text-[#9BA9A2]">
                                Belum ada transaksi tercatat.
                            </p>
                        ) : (
                            <div className="space-y-3">
                                {recentTransactions.map((trx) => {
                                    const isExpanded = expandedTrxId === trx.id;

                                    return (
                                        <div
                                            key={trx.id}
                                            className="rounded-xl border border-[#EDE7DA] bg-[#FCFBF8]/80 p-3.5 transition-all hover:border-[#C8A96A]/45 dark:border-white/[0.08] dark:bg-white/[0.025] dark:hover:border-[#C8A96A]/35"
                                        >
                                            <div className="flex items-start justify-between gap-2">
                                                <div className="min-w-0">
                                                    <div className="font-mono text-xs font-semibold text-[#111815] dark:text-[#FAF7F0]">
                                                        {trx.invoiceNumber}
                                                    </div>
                                                    <div className="mt-0.5 truncate text-xs font-medium text-[#2A322E] dark:text-[#DFDBD0]">
                                                        {trx.customerName}
                                                        {trx.customerVillage
                                                            ? ` · ${trx.customerVillage}`
                                                            : ''}
                                                    </div>
                                                    <div className="mt-0.5 flex items-center gap-1 text-[11px] text-[#626A65] dark:text-[#9BA9A2]">
                                                        <Clock className="h-3 w-3 shrink-0" />
                                                        <span>{trx.date}</span>
                                                    </div>
                                                </div>

                                                <div className="shrink-0 text-right">
                                                    <div className="font-mono text-sm font-bold text-[#111815] tabular-nums dark:text-[#FAF7F0]">
                                                        {formatRupiah(
                                                            trx.totalAmount,
                                                        )}
                                                    </div>
                                                    <span
                                                        className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                                            trx.paymentMethod ===
                                                            'debt'
                                                                ? 'bg-amber-500/15 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                                                                : 'bg-emerald-500/15 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                                                        }`}
                                                    >
                                                        {trx.paymentMethod ===
                                                        'debt'
                                                            ? 'Tempo (Bon)'
                                                            : trx.paymentMethod ===
                                                                'transfer'
                                                              ? 'Transfer Lunas'
                                                              : 'Tunai Lunas'}
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[#EFEAE0] pt-2 dark:border-white/10">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setExpandedTrxId(
                                                            isExpanded
                                                                ? null
                                                                : trx.id,
                                                        )
                                                    }
                                                    className="inline-flex min-w-0 items-center gap-1 text-[11px] font-medium text-[#626A65] hover:text-[#111815] dark:text-[#9BA9A2] dark:hover:text-[#FAF7F0]"
                                                >
                                                    <span className="truncate">
                                                        {trx.items.length} item
                                                        belanja
                                                    </span>
                                                    <ChevronDown
                                                        className={`h-3 w-3 shrink-0 transition-transform ${
                                                            isExpanded
                                                                ? 'rotate-180'
                                                                : ''
                                                        }`}
                                                    />
                                                </button>

                                                <Link
                                                    href={pos.index({
                                                        query: {
                                                            receipt:
                                                                trx.invoiceNumber,
                                                        },
                                                    })}
                                                    className="inline-flex shrink-0 items-center gap-0.5 text-[11px] font-semibold text-[#0F3327] hover:underline dark:text-[#E5C98E]"
                                                >
                                                    <span>Buka Nota</span>
                                                    <ArrowUpRight className="h-3 w-3" />
                                                </Link>
                                            </div>

                                            {isExpanded && (
                                                <ul className="mt-2 space-y-1 rounded-lg border border-[#E5DFD2]/80 bg-white/80 p-2 text-[11px] text-[#4E5752] dark:border-white/10 dark:bg-white/[0.03] dark:text-[#B6C2BC]">
                                                    {trx.items.map((item) => (
                                                        <li
                                                            key={item.id}
                                                            className="flex items-center justify-between gap-2"
                                                        >
                                                            <span className="truncate">
                                                                {
                                                                    item.productName
                                                                }{' '}
                                                                ×{' '}
                                                                {item.quantity}
                                                            </span>
                                                            <span className="shrink-0 font-mono font-medium text-[#111815] dark:text-[#FAF7F0]">
                                                                {formatRupiah(
                                                                    item.subtotal,
                                                                )}
                                                            </span>
                                                        </li>
                                                    ))}
                                                </ul>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    {/* Panel 4: Bon Tempo Jatuh Tempo with 1-Tap WhatsApp Reminder */}
                    <div className={`${cardSurfaceClass} p-5 sm:p-6`}>
                        <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#C8A96A]/65 to-transparent"
                        />

                        <div className="mb-4 flex items-center justify-between gap-2">
                            <div>
                                <div className="mb-1 inline-flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.16em] text-[#7A6234] uppercase dark:text-[#E5C98E]">
                                    <BookOpen className="h-3 w-3" />
                                    <span>Pengingat Panen</span>
                                </div>
                                <h2 className="text-base font-bold text-[#111815] dark:text-[#FAF7F0]">
                                    Bon Tempo Jatuh Tempo
                                </h2>
                            </div>
                            <Link
                                href={debts.index()}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F3327] hover:underline dark:text-[#E5C98E]"
                            >
                                <span>Kelola Bon</span>
                                <ArrowUpRight className="h-3.5 w-3.5" />
                            </Link>
                        </div>

                        {upcomingDebts.length === 0 ? (
                            <p className="rounded-xl border border-[#E5DFD2] bg-[#FAF7F1] py-8 text-center text-xs text-[#626A65] dark:border-white/10 dark:bg-white/[0.03] dark:text-[#9BA9A2]">
                                Tidak ada bon tempo aktif.
                            </p>
                        ) : (
                            <div className="space-y-3">
                                {upcomingDebts.map((debt) => {
                                    const isOverdue =
                                        debt.dueDate !== null &&
                                        debt.dueDate < todayIso;

                                    return (
                                        <div
                                            key={debt.id}
                                            className="rounded-xl border border-[#EDE7DA] bg-[#FCFBF8]/80 p-3.5 dark:border-white/[0.08] dark:bg-white/[0.025]"
                                        >
                                            <div className="flex items-start justify-between gap-2">
                                                <div className="min-w-0">
                                                    <span className="block truncate text-xs font-semibold text-[#111815] dark:text-[#FAF7F0]">
                                                        {debt.customerName}
                                                    </span>
                                                    <span className="mt-0.5 block truncate text-[11px] text-[#626A65] dark:text-[#9BA9A2]">
                                                        {debt.customerVillage ??
                                                            'Cikajang'}
                                                        {debt.cropType
                                                            ? ` · ${debt.cropType}`
                                                            : ''}
                                                    </span>
                                                </div>

                                                <span className="shrink-0 font-mono text-sm font-bold text-rose-700 tabular-nums dark:text-rose-300">
                                                    {formatRupiah(
                                                        debt.remainingAmount,
                                                    )}
                                                </span>
                                            </div>

                                            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                                                <span
                                                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold ${
                                                        isOverdue
                                                            ? 'bg-rose-500/15 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                                                            : 'bg-amber-500/15 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                                                    }`}
                                                >
                                                    <Clock className="h-3 w-3" />
                                                    <span>
                                                        {isOverdue
                                                            ? `Lewat Tempo: ${debt.dueDate}`
                                                            : `Tempo: ${debt.dueDate ?? 'Belum ditentukan'}`}
                                                    </span>
                                                </span>

                                                {debt.customerPhone && (
                                                    <a
                                                        href={buildDebtReminderHref(
                                                            debt,
                                                        )}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="inline-flex min-h-[34px] touch-manipulation items-center gap-1 rounded-lg border border-emerald-700/20 bg-emerald-500/12 px-2.5 py-1.5 text-[11px] font-semibold text-[#0F3327] transition-colors hover:bg-emerald-500/20 sm:min-h-0 sm:py-1 dark:border-emerald-400/25 dark:bg-emerald-400/15 dark:text-emerald-300"
                                                    >
                                                        <MessageCircle className="h-3 w-3" />
                                                        <span>Ingatkan WA</span>
                                                    </a>
                                                )}
                                            </div>

                                            {debt.notes && (
                                                <p className="mt-2 rounded-lg border border-[#E5DFD2]/80 bg-white/80 px-2.5 py-1.5 text-[11px] text-[#626A65] italic dark:border-white/10 dark:bg-white/[0.03] dark:text-[#9BA9A2]">
                                                    &quot;{debt.notes}&quot;
                                                </p>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>
            </section>
        </div>
    );
}
