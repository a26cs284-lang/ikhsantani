import { Head, Link, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowUpRight,
    BookOpen,
    CheckCircle2,
    Clock,
    MapPin,
    Package,
    Plus,
    ShoppingCart,
    TrendingUp,
} from 'lucide-react';
import { formatRupiah } from '@/lib/format';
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

export default function Dashboard({
    stats,
    lowStockProducts,
    categoryBreakdown,
    recentTransactions,
    upcomingDebts,
}: DashboardProps) {
    const { store } = usePage().props;

    return (
        <div className="space-y-6">
            <Head title="Ringkasan Operasional" />

            {/* UMKM Identity Banner */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs sm:p-5">
                <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                    <div>
                        <div className="mb-1 flex items-center gap-2 text-xs font-semibold text-emerald-800">
                            <span>Sistem Operasional Toko Pertanian</span>
                            <span aria-hidden="true">·</span>
                            <span>Cikajang, Garut</span>
                        </div>
                        <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                            {store.name}
                        </h1>
                        <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-600 sm:text-sm">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                            <span>{store.address}</span>
                            <span aria-hidden="true" className="text-slate-300">
                                ·
                            </span>
                            <span>
                                Pemilik: <strong>{store.owner_name}</strong>
                            </span>
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                        <Link
                            href={pos.index()}
                            className="flex min-h-[40px] flex-1 touch-manipulation items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2.5 text-xs font-semibold whitespace-nowrap text-white shadow-xs transition-colors hover:bg-emerald-800 active:bg-emerald-900 sm:flex-none"
                        >
                            <ShoppingCart className="h-3.5 w-3.5" />
                            <span>Buka Kasir Penjualan</span>
                        </Link>
                        <Link
                            href={inventory.index()}
                            className="flex min-h-[40px] flex-1 touch-manipulation items-center justify-center gap-1.5 rounded-lg bg-slate-100 px-4 py-2.5 text-xs font-medium whitespace-nowrap text-slate-700 transition-colors hover:bg-slate-200 active:bg-slate-300 sm:flex-none"
                        >
                            <Plus className="h-3.5 w-3.5" />
                            <span>Tambah Obat / Pupuk</span>
                        </Link>
                    </div>
                </div>
            </div>

            {/* KPI Cards Grid */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
                    <div className="mb-2 flex items-center justify-between text-xs font-medium text-slate-500">
                        <span>Total Nilai Aset Stok</span>
                        <Package className="h-4 w-4 text-emerald-600" />
                    </div>
                    <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
                        {formatRupiah(stats.totalStockValue)}
                    </div>
                    <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                        <span>{stats.productCount} Jenis Produk</span>
                        <span className="font-medium text-emerald-700">
                            Potensi Margin:{' '}
                            {formatRupiah(stats.potentialProfit)}
                        </span>
                    </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
                    <div className="mb-2 flex items-center justify-between text-xs font-medium text-slate-500">
                        <span>Omzet Transaksi Hari Ini</span>
                        <TrendingUp className="h-4 w-4 text-emerald-600" />
                    </div>
                    <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
                        {formatRupiah(stats.todayRevenue)}
                    </div>
                    <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                        <span>
                            {stats.todayTransactionsCount} Transaksi Terproses
                        </span>
                        <Link
                            href={pos.index()}
                            className="flex items-center gap-0.5 font-medium text-emerald-700 hover:text-emerald-800"
                        >
                            <span>Riwayat</span>
                            <ArrowUpRight className="h-3 w-3" />
                        </Link>
                    </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
                    <div className="mb-2 flex items-center justify-between text-xs font-medium text-slate-500">
                        <span>Peringatan Stok Menipis</span>
                        <AlertTriangle
                            className={`h-4 w-4 ${stats.lowStockCount > 0 ? 'text-amber-600' : 'text-slate-400'}`}
                        />
                    </div>
                    <div className="flex items-baseline gap-2">
                        <span className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
                            {stats.lowStockCount}
                        </span>
                        <span className="text-xs text-slate-500">
                            item di bawah batas
                        </span>
                    </div>
                    <div className="mt-2 flex items-center justify-between text-xs">
                        <span className="font-medium text-rose-600">
                            {stats.outOfStockCount} Habis Total
                        </span>
                        {stats.lowStockCount > 0 && (
                            <Link
                                href={inventory.index({
                                    query: { low_stock: 1 },
                                })}
                                className="font-semibold text-amber-800 underline underline-offset-2 hover:text-amber-900"
                            >
                                Lihat Daftar Kritis
                            </Link>
                        )}
                    </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
                    <div className="mb-2 flex items-center justify-between text-xs font-medium text-slate-500">
                        <span>Total Bon Tempo (Piutang)</span>
                        <BookOpen className="h-4 w-4 text-blue-600" />
                    </div>
                    <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
                        {formatRupiah(stats.totalRemainingDebt)}
                    </div>
                    <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                        <span>{stats.activeDebtsCount} Petani Belum Lunas</span>
                        <Link
                            href={debts.index()}
                            className="flex items-center gap-0.5 font-medium text-blue-700 hover:text-blue-800"
                        >
                            <span>Buka Buku Bon</span>
                            <ArrowUpRight className="h-3 w-3" />
                        </Link>
                    </div>
                </div>
            </div>

            {/* Main Two-Column Operational Layout */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                {/* Left Column */}
                <div className="space-y-6 lg:col-span-2">
                    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
                        <div className="mb-4 flex items-center justify-between">
                            <div>
                                <h2 className="text-base font-bold text-slate-900">
                                    Perhatian Stok Menipis (Prioritas Kulakan)
                                </h2>
                                <p className="text-xs text-slate-500">
                                    Membantu mengoptimalkan modal usaha agar
                                    tidak kehabisan obat &amp; pupuk saat petani
                                    membutuhkan.
                                </p>
                            </div>
                            <Link
                                href={inventory.index()}
                                className="flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
                            >
                                <span>Semua Produk</span>
                                <ArrowUpRight className="h-3 w-3" />
                            </Link>
                        </div>

                        {lowStockProducts.length === 0 ? (
                            <div className="rounded-lg border border-slate-100 bg-slate-50 py-8 text-center">
                                <CheckCircle2 className="mx-auto mb-2 h-8 w-8 text-emerald-600" />
                                <p className="text-sm font-medium text-slate-800">
                                    Semua stok obat dan pupuk dalam kondisi aman
                                </p>
                                <p className="text-xs text-slate-500">
                                    Tidak ada item yang berada di bawah stok
                                    minimum.
                                </p>
                            </div>
                        ) : (
                            <div className="divide-y divide-slate-100">
                                {lowStockProducts.map((product) => (
                                    <div
                                        key={product.id}
                                        className="flex items-center justify-between gap-4 py-3"
                                    >
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-2">
                                                <span className="truncate text-sm font-semibold text-slate-900">
                                                    {product.name}
                                                </span>
                                                <span className="font-mono text-xs text-slate-500">
                                                    {product.sku}
                                                </span>
                                            </div>
                                            <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                                                <span>{product.category}</span>
                                                <span aria-hidden="true">
                                                    ·
                                                </span>
                                                <span>{product.unit}</span>
                                            </div>
                                        </div>

                                        <div className="shrink-0 text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                <span className="text-xs text-slate-500">
                                                    Tersisa:
                                                </span>
                                                <span
                                                    className={`rounded px-2 py-0.5 font-mono text-sm font-bold ${
                                                        product.stock === 0
                                                            ? 'bg-rose-100 text-rose-800'
                                                            : 'bg-amber-100 text-amber-800'
                                                    }`}
                                                >
                                                    {product.stock}
                                                </span>
                                                <span className="font-mono text-xs text-slate-400">
                                                    / min {product.minStock}
                                                </span>
                                            </div>
                                            <div className="mt-0.5 font-mono text-xs text-slate-600">
                                                Modal:{' '}
                                                {product.costPrice !== null
                                                    ? formatRupiah(
                                                          product.costPrice,
                                                      )
                                                    : '-'}{' '}
                                                · Jual:{' '}
                                                {formatRupiah(
                                                    product.sellingPrice,
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
                        <h2 className="mb-1 text-base font-bold text-slate-900">
                            Sebaran Sarana Pertanian di Toko
                        </h2>
                        <p className="mb-4 text-xs text-slate-500">
                            Klasifikasi obat hama, jamur, rumput liar, pupuk dan
                            zat pengatur tumbuh (ZPT).
                        </p>

                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                            {categoryBreakdown.map((info) => (
                                <div
                                    key={info.category}
                                    className="rounded-lg border border-slate-100 bg-slate-50 p-3"
                                >
                                    <span className="block truncate text-xs font-semibold text-slate-700">
                                        {info.category}
                                    </span>
                                    <div className="mt-1 flex items-baseline justify-between">
                                        <span className="font-mono text-lg font-bold text-slate-900 tabular-nums">
                                            {info.count}{' '}
                                            <span className="text-xs font-normal text-slate-500">
                                                item
                                            </span>
                                        </span>
                                        <span className="font-mono text-xs font-medium text-emerald-700">
                                            {info.totalUnits} unit
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Right Column */}
                <div className="space-y-6">
                    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
                        <div className="mb-4 flex items-center justify-between">
                            <h2 className="text-base font-bold text-slate-900">
                                Transaksi Kasir Terakhir
                            </h2>
                            <Link
                                href={pos.index()}
                                className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
                            >
                                Lihat Semua
                            </Link>
                        </div>

                        {recentTransactions.length === 0 ? (
                            <p className="py-6 text-center text-xs text-slate-400">
                                Belum ada transaksi tercatat.
                            </p>
                        ) : (
                            <div className="space-y-3">
                                {recentTransactions.map((trx) => (
                                    <Link
                                        key={trx.id}
                                        href={pos.index({
                                            query: {
                                                receipt: trx.invoiceNumber,
                                            },
                                        })}
                                        className="block rounded-lg border border-slate-100 p-3 transition-colors hover:border-slate-300 hover:bg-slate-50/50"
                                    >
                                        <div className="flex items-start justify-between gap-2">
                                            <div>
                                                <div className="font-mono text-xs font-semibold text-slate-900">
                                                    {trx.invoiceNumber}
                                                </div>
                                                <div className="mt-0.5 text-xs font-medium text-slate-700">
                                                    {trx.customerName}
                                                </div>
                                                <div className="flex items-center gap-1 text-[11px] text-slate-500">
                                                    <Clock className="h-3 w-3 text-slate-400" />
                                                    <span>{trx.date}</span>
                                                </div>
                                            </div>

                                            <div className="text-right">
                                                <div className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                                                    {formatRupiah(
                                                        trx.totalAmount,
                                                    )}
                                                </div>
                                                <span
                                                    className={`mt-1 inline-block rounded px-2 py-0.5 text-[11px] font-semibold ${
                                                        trx.paymentMethod ===
                                                        'debt'
                                                            ? 'bg-amber-100 text-amber-900'
                                                            : 'bg-emerald-100 text-emerald-900'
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

                                        <div className="mt-2 truncate border-t border-slate-100 pt-2 text-[11px] text-slate-500">
                                            {trx.items
                                                .map(
                                                    (item) =>
                                                        `${item.productName} (${item.quantity})`,
                                                )
                                                .join(', ')}
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
                        <div className="mb-3 flex items-center justify-between">
                            <div>
                                <h2 className="text-base font-bold text-slate-900">
                                    Bon Tempo Jatuh Tempo
                                </h2>
                                <p className="text-xs text-slate-500">
                                    Pengingat penagihan panen petani
                                </p>
                            </div>
                            <Link
                                href={debts.index()}
                                className="text-xs font-semibold text-blue-700 hover:text-blue-800"
                            >
                                Kelola Bon
                            </Link>
                        </div>

                        {upcomingDebts.length === 0 ? (
                            <p className="py-6 text-center text-xs text-slate-400">
                                Tidak ada bon tempo aktif.
                            </p>
                        ) : (
                            <div className="space-y-2.5">
                                {upcomingDebts.map((debt) => (
                                    <div
                                        key={debt.id}
                                        className="rounded-lg border border-slate-200/70 bg-slate-50 p-3"
                                    >
                                        <div className="flex items-center justify-between text-xs font-semibold text-slate-900">
                                            <span>{debt.customerName}</span>
                                            <span className="font-mono text-rose-700">
                                                {formatRupiah(
                                                    debt.remainingAmount,
                                                )}
                                            </span>
                                        </div>
                                        <div className="mt-0.5 flex items-center justify-between text-[11px] text-slate-500">
                                            <span>
                                                {debt.customerVillage ??
                                                    'Cikajang'}
                                            </span>
                                            <span className="font-medium text-amber-800">
                                                Tempo:{' '}
                                                {debt.dueDate ??
                                                    'Belum ditentukan'}
                                            </span>
                                        </div>
                                        {debt.notes && (
                                            <div className="mt-1 rounded border border-slate-100 bg-white p-1 text-[11px] text-slate-600 italic">
                                                &quot;{debt.notes}&quot;
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
