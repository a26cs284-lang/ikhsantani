import { Head, useForm, usePage } from '@inertiajs/react';
import {
    AlertCircle,
    BookOpen,
    Calendar,
    CheckCircle2,
    History,
    MapPin,
    MessageCircle,
    Search,
    X,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { useMemo, useState } from 'react';
import InputError from '@/components/input-error';
import { buildWhatsAppUrl, formatRupiah } from '@/lib/format';
import debtsRoutes from '@/routes/debts';
import type { DebtPaymentMethod, DebtRecord, DebtStatus } from '@/types';

type DebtSummary = {
    totalOutstanding: number;
    totalPaid: number;
    totalAllDebt: number;
    activeDebtorsCount: number;
};

type DebtsIndexProps = {
    debts: DebtRecord[];
    summary: DebtSummary;
};

type PaymentFormState = {
    amount: number;
    payment_method: DebtPaymentMethod;
    note: string;
};

export default function DebtsIndex({ debts, summary }: DebtsIndexProps) {
    const { store } = usePage().props;

    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState<'all' | DebtStatus>('all');
    const [activePaymentDebt, setActivePaymentDebt] =
        useState<DebtRecord | null>(null);
    const [historyDebt, setHistoryDebt] = useState<DebtRecord | null>(null);

    const paymentForm = useForm<PaymentFormState>({
        amount: 0,
        payment_method: 'cash',
        note: 'Pelunasan bon panen',
    });

    const filteredDebts = useMemo(() => {
        const keyword = searchQuery.trim().toLowerCase();

        return debts.filter((debt) => {
            const matchSearch =
                keyword === '' ||
                debt.customerName.toLowerCase().includes(keyword) ||
                (debt.customerVillage ?? '').toLowerCase().includes(keyword) ||
                debt.invoiceNumber.toLowerCase().includes(keyword) ||
                (debt.cropType ?? '').toLowerCase().includes(keyword);

            const matchStatus =
                statusFilter === 'all' || debt.status === statusFilter;

            return matchSearch && matchStatus;
        });
    }, [debts, searchQuery, statusFilter]);

    const openPaymentModal = (debt: DebtRecord) => {
        paymentForm.clearErrors();
        paymentForm.setData({
            amount: debt.remainingAmount,
            payment_method: 'cash',
            note: 'Pelunasan bon panen',
        });
        setActivePaymentDebt(debt);
    };

    const handleRecordPayment = (e: FormEvent) => {
        e.preventDefault();
        if (!activePaymentDebt || paymentForm.data.amount <= 0) return;

        paymentForm.post(debtsRoutes.payments.store.url(activePaymentDebt.id), {
            preserveScroll: true,
            onSuccess: () => {
                setActivePaymentDebt(null);
            },
        });
    };

    const sendWhatsAppReminder = (debt: DebtRecord) => {
        const dueDateText = debt.dueDate
            ? ` dengan perkiraan tempo ${debt.dueDate}`
            : '';
        const message = `Sampurasun Bapak/Ibu ${debt.customerName}.\n\nKami dari ${store.name} (${store.owner_name}). Mengingatkan catatan bon sarana pertanian dengan no. nota ${debt.invoiceNumber} saat ini masih ada sisa sebesar *${formatRupiah(debt.remainingAmount)}*${dueDateText}.\n\nJika panen sudah selesai dan hendak melunasi di toko, hatur nuhun pisan. Semoga tanaman hasil panen berkah dan lancar.`;

        window.open(
            buildWhatsAppUrl(debt.customerPhone, message),
            '_blank',
            'noopener,noreferrer',
        );
    };

    const collectionRate =
        summary.totalAllDebt > 0
            ? Math.round((summary.totalPaid / summary.totalAllDebt) * 100)
            : 0;

    return (
        <div className="space-y-4 sm:space-y-6">
            <Head title="Buku Utang Petani" />

            {/* Header */}
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                <div>
                    <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                        Buku Catatan Bon Petani (Piutang Usaha)
                    </h1>
                    <p className="text-xs text-slate-500">
                        Digitalisasi buku bon kertas Toko Ikhsan Tani agar tidak
                        ada bon yang tercecer atau terlewat ditagih saat panen.
                    </p>
                </div>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs sm:p-5">
                    <div className="mb-1 flex items-center justify-between text-xs font-medium text-slate-500">
                        <span>Total Piutang Belum Lunas</span>
                        <AlertCircle className="h-4 w-4 text-rose-600" />
                    </div>
                    <div className="font-mono text-xl font-bold text-rose-700 tabular-nums sm:text-2xl">
                        {formatRupiah(summary.totalOutstanding)}
                    </div>
                    <div className="mt-1 text-xs text-slate-500 sm:mt-2">
                        Dari <strong>{summary.activeDebtorsCount}</strong>{' '}
                        petani di Cikajang
                    </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs sm:p-5">
                    <div className="mb-1 flex items-center justify-between text-xs font-medium text-slate-500">
                        <span>Total Piutang Terbayar</span>
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    </div>
                    <div className="font-mono text-xl font-bold text-emerald-700 tabular-nums sm:text-2xl">
                        {formatRupiah(summary.totalPaid)}
                    </div>
                    <div className="mt-1 text-xs text-slate-500 sm:mt-2">
                        Kas masuk dari pelunasan bon
                    </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs sm:p-5">
                    <div className="mb-1 flex items-center justify-between text-xs font-medium text-slate-500">
                        <span>Total Nilai Keseluruhan Bon</span>
                        <BookOpen className="h-4 w-4 text-slate-500" />
                    </div>
                    <div className="font-mono text-xl font-bold text-slate-900 tabular-nums sm:text-2xl">
                        {formatRupiah(summary.totalAllDebt)}
                    </div>
                    <div className="mt-1 text-xs text-slate-500 sm:mt-2">
                        Tingkat pelunasan: {collectionRate}%
                    </div>
                </div>
            </div>

            {/* Filter & Search */}
            <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-2xs sm:p-4 md:flex-row md:items-center">
                <div className="relative flex-1">
                    <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Cari nama petani, dusun (Cihideung, Simpang), atau no. nota..."
                        className="min-h-[38px] w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm transition-colors focus:border-emerald-600 focus:bg-white focus:outline-none"
                    />
                </div>

                <div className="no-scrollbar flex items-center gap-1 overflow-x-auto pb-1 text-xs">
                    {(
                        [
                            { id: 'all', label: 'Semua Status' },
                            { id: 'unpaid', label: 'Belum Bayar' },
                            { id: 'partial', label: 'Dicicil Sebagian' },
                            { id: 'paid', label: 'Lunas' },
                        ] as const
                    ).map((tab) => (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => setStatusFilter(tab.id)}
                            className={`min-h-[34px] touch-manipulation rounded-lg px-3 py-1.5 font-medium whitespace-nowrap transition-colors ${
                                statusFilter === tab.id
                                    ? 'bg-slate-900 font-semibold text-white'
                                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Mobile Card View */}
            <div className="block space-y-3 md:hidden">
                {filteredDebts.length === 0 ? (
                    <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-slate-500">
                        <BookOpen className="mx-auto mb-2 h-8 w-8 text-slate-300" />
                        <p className="text-sm font-medium text-slate-700">
                            Tidak ada catatan bon yang sesuai
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                            Coba sesuaikan pencarian atau filter status.
                        </p>
                    </div>
                ) : (
                    filteredDebts.map((debt) => {
                        const isPaid = debt.status === 'paid';
                        const isPartial = debt.status === 'partial';
                        const pctPaid =
                            debt.totalAmount > 0
                                ? Math.round(
                                      (debt.paidAmount / debt.totalAmount) *
                                          100,
                                  )
                                : 0;

                        return (
                            <div
                                key={debt.id}
                                className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs"
                            >
                                <div className="flex items-start justify-between gap-2">
                                    <div>
                                        <h3 className="text-sm font-bold text-slate-900">
                                            {debt.customerName}
                                        </h3>
                                        <div className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                                            <MapPin className="h-3 w-3 text-slate-400" />
                                            <span>
                                                {debt.customerVillage ??
                                                    'Cikajang'}
                                            </span>
                                            {debt.cropType && (
                                                <>
                                                    <span aria-hidden="true">
                                                        ·
                                                    </span>
                                                    <span className="font-medium text-emerald-800">
                                                        {debt.cropType}
                                                    </span>
                                                </>
                                            )}
                                        </div>
                                    </div>

                                    <span
                                        className={`shrink-0 rounded px-2 py-0.5 text-[11px] font-semibold ${
                                            isPaid
                                                ? 'bg-emerald-100 text-emerald-800'
                                                : isPartial
                                                  ? 'bg-amber-100 text-amber-900'
                                                  : 'bg-rose-100 text-rose-800'
                                        }`}
                                    >
                                        {isPaid
                                            ? 'Lunas'
                                            : isPartial
                                              ? 'Dicicil'
                                              : 'Belum Bayar'}
                                    </span>
                                </div>

                                <div className="space-y-1">
                                    <div className="flex justify-between text-[11px]">
                                        <span className="text-slate-500">
                                            Sisa Utang:
                                        </span>
                                        <span className="font-mono text-xs font-bold text-rose-700">
                                            {formatRupiah(debt.remainingAmount)}
                                        </span>
                                    </div>
                                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                                        <div
                                            className="h-2 rounded-full bg-emerald-600 transition-all"
                                            style={{ width: `${pctPaid}%` }}
                                        />
                                    </div>
                                    <div className="flex justify-between font-mono text-[10px] text-slate-400">
                                        <span>
                                            Terbayar:{' '}
                                            {formatRupiah(debt.paidAmount)} (
                                            {pctPaid}%)
                                        </span>
                                        <span>
                                            Total:{' '}
                                            {formatRupiah(debt.totalAmount)}
                                        </span>
                                    </div>
                                </div>

                                <div className="flex items-center justify-between border-t border-slate-100 pt-2 text-xs text-slate-500">
                                    <div className="flex items-center gap-1 text-[11px]">
                                        <Calendar className="h-3 w-3 text-slate-400" />
                                        <span>
                                            Tempo:{' '}
                                            <strong className="text-slate-800">
                                                {debt.dueDate ?? '-'}
                                            </strong>
                                        </span>
                                    </div>

                                    <div className="flex items-center gap-1.5">
                                        {!isPaid && (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    openPaymentModal(debt)
                                                }
                                                className="min-h-[34px] touch-manipulation rounded-md bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-800 active:bg-emerald-900"
                                            >
                                                Catat Bayar
                                            </button>
                                        )}

                                        <button
                                            type="button"
                                            onClick={() => setHistoryDebt(debt)}
                                            className="flex min-h-[34px] min-w-[34px] items-center justify-center rounded-md p-1.5 text-slate-600 hover:bg-slate-100"
                                            title="Riwayat"
                                        >
                                            <History className="h-4 w-4" />
                                        </button>

                                        {debt.customerPhone &&
                                            debt.customerPhone !== '-' &&
                                            !isPaid && (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        sendWhatsAppReminder(
                                                            debt,
                                                        )
                                                    }
                                                    className="flex min-h-[34px] min-w-[34px] items-center justify-center rounded-md bg-emerald-50 p-1.5 text-emerald-700 hover:bg-emerald-100"
                                                    title="Kirim WhatsApp"
                                                >
                                                    <MessageCircle className="h-4 w-4" />
                                                </button>
                                            )}
                                    </div>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>

            {/* Desktop Ledger Table */}
            <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs md:block">
                <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-sm">
                        <thead>
                            <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold tracking-wider text-slate-600 uppercase">
                                <th className="px-4 py-3">
                                    Petani &amp; Lokasi
                                </th>
                                <th className="px-4 py-3">
                                    No. Bon &amp; Tanggal
                                </th>
                                <th className="px-4 py-3 text-right">
                                    Total Bon
                                </th>
                                <th className="px-4 py-3 text-right">
                                    Sudah Dibayar
                                </th>
                                <th className="px-4 py-3 text-right">
                                    Sisa Piutang
                                </th>
                                <th className="px-4 py-3">Jatuh Tempo</th>
                                <th className="px-4 py-3 text-center">
                                    Status
                                </th>
                                <th className="px-4 py-3 text-center">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {filteredDebts.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={8}
                                        className="py-12 text-center text-slate-500"
                                    >
                                        <BookOpen className="mx-auto mb-2 h-8 w-8 text-slate-300" />
                                        <p className="text-sm font-medium text-slate-700">
                                            Tidak ada catatan bon yang sesuai
                                        </p>
                                        <p className="mt-1 text-xs text-slate-400">
                                            Coba sesuaikan pencarian atau filter
                                            status.
                                        </p>
                                    </td>
                                </tr>
                            ) : (
                                filteredDebts.map((debt) => {
                                    const isPaid = debt.status === 'paid';
                                    const isPartial = debt.status === 'partial';

                                    return (
                                        <tr
                                            key={debt.id}
                                            className="transition-colors hover:bg-slate-50/70"
                                        >
                                            <td className="px-4 py-3.5">
                                                <div className="font-semibold text-slate-900">
                                                    {debt.customerName}
                                                </div>
                                                <div className="text-xs text-slate-500">
                                                    {debt.customerVillage ??
                                                        '-'}
                                                </div>
                                                {debt.cropType && (
                                                    <div className="mt-0.5 text-[11px] font-medium text-emerald-800">
                                                        {debt.cropType}
                                                    </div>
                                                )}
                                                {debt.customerPhone &&
                                                    debt.customerPhone !==
                                                        '-' && (
                                                        <div className="font-mono text-[11px] text-slate-400">
                                                            {debt.customerPhone}
                                                        </div>
                                                    )}
                                            </td>

                                            <td className="px-4 py-3.5 text-xs whitespace-nowrap">
                                                <span className="block font-mono font-medium text-slate-900">
                                                    {debt.invoiceNumber}
                                                </span>
                                                <span className="text-[11px] text-slate-500">
                                                    {debt.date}
                                                </span>
                                                {debt.notes && (
                                                    <div
                                                        className="max-w-xs truncate text-[11px] text-slate-500 italic"
                                                        title={debt.notes}
                                                    >
                                                        &quot;{debt.notes}&quot;
                                                    </div>
                                                )}
                                            </td>

                                            <td className="px-4 py-3.5 text-right font-mono text-xs whitespace-nowrap text-slate-600 tabular-nums">
                                                {formatRupiah(debt.totalAmount)}
                                            </td>

                                            <td className="px-4 py-3.5 text-right font-mono text-xs font-semibold whitespace-nowrap text-emerald-700 tabular-nums">
                                                {formatRupiah(debt.paidAmount)}
                                            </td>

                                            <td className="px-4 py-3.5 text-right font-mono text-sm font-bold whitespace-nowrap tabular-nums">
                                                <span
                                                    className={
                                                        debt.remainingAmount > 0
                                                            ? 'text-rose-700'
                                                            : 'text-slate-400'
                                                    }
                                                >
                                                    {formatRupiah(
                                                        debt.remainingAmount,
                                                    )}
                                                </span>
                                            </td>

                                            <td className="px-4 py-3.5 text-xs whitespace-nowrap">
                                                <div className="flex items-center gap-1.5 text-slate-700">
                                                    <Calendar className="h-3.5 w-3.5 text-slate-400" />
                                                    <span>
                                                        {debt.dueDate ?? '-'}
                                                    </span>
                                                </div>
                                            </td>

                                            <td className="px-4 py-3.5 text-center whitespace-nowrap">
                                                <span
                                                    className={`inline-block rounded px-2.5 py-0.5 text-xs font-semibold ${
                                                        isPaid
                                                            ? 'bg-emerald-100 text-emerald-800'
                                                            : isPartial
                                                              ? 'bg-amber-100 text-amber-900'
                                                              : 'bg-rose-100 text-rose-800'
                                                    }`}
                                                >
                                                    {isPaid
                                                        ? 'Lunas'
                                                        : isPartial
                                                          ? 'Dicicil Sebagian'
                                                          : 'Belum Bayar'}
                                                </span>
                                            </td>

                                            <td className="px-4 py-3.5 text-center whitespace-nowrap">
                                                <div className="flex items-center justify-center gap-1.5">
                                                    {!isPaid && (
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                openPaymentModal(
                                                                    debt,
                                                                )
                                                            }
                                                            className="rounded bg-emerald-700 px-2.5 py-1 text-xs font-semibold text-white transition-colors hover:bg-emerald-800"
                                                            title="Catat Pembayaran Petani"
                                                        >
                                                            Catat Bayar
                                                        </button>
                                                    )}

                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setHistoryDebt(debt)
                                                        }
                                                        className="rounded p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
                                                        title="Riwayat Cicilan"
                                                    >
                                                        <History className="h-3.5 w-3.5" />
                                                    </button>

                                                    {debt.customerPhone &&
                                                        debt.customerPhone !==
                                                            '-' &&
                                                        !isPaid && (
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    sendWhatsAppReminder(
                                                                        debt,
                                                                    )
                                                                }
                                                                className="rounded p-1.5 text-emerald-700 transition-colors hover:bg-emerald-50"
                                                                title="Kirim Pengingat WhatsApp"
                                                            >
                                                                <MessageCircle className="h-3.5 w-3.5" />
                                                            </button>
                                                        )}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Record Payment Modal */}
            {activePaymentDebt && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-xs sm:p-4">
                    <div className="w-full max-w-md animate-in space-y-4 rounded-xl border border-slate-200 bg-white p-5 text-xs shadow-xl duration-150 zoom-in-95 fade-in">
                        <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                            <div>
                                <h3 className="text-sm font-bold text-slate-900">
                                    Catat Pembayaran Bon Petani
                                </h3>
                                <p className="text-[11px] text-slate-500">
                                    {activePaymentDebt.customerName} (
                                    {activePaymentDebt.invoiceNumber})
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setActivePaymentDebt(null)}
                                className="p-1 text-slate-400 hover:text-slate-600"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <div className="space-y-1 rounded-lg bg-slate-50 p-3 font-mono">
                            <div className="flex justify-between text-slate-600">
                                <span>Total Bon Awal:</span>
                                <span>
                                    {formatRupiah(
                                        activePaymentDebt.totalAmount,
                                    )}
                                </span>
                            </div>
                            <div className="flex justify-between text-slate-600">
                                <span>Sudah Dibayar:</span>
                                <span className="text-emerald-700">
                                    {formatRupiah(activePaymentDebt.paidAmount)}
                                </span>
                            </div>
                            <div className="flex justify-between border-t border-slate-200 pt-1 text-sm font-bold text-rose-700">
                                <span>Sisa Piutang Saat Ini:</span>
                                <span>
                                    {formatRupiah(
                                        activePaymentDebt.remainingAmount,
                                    )}
                                </span>
                            </div>
                        </div>

                        <form
                            onSubmit={handleRecordPayment}
                            className="space-y-3"
                        >
                            <div>
                                <label className="mb-1 block font-medium text-slate-700">
                                    Nominal Pembayaran Diterima (Rp) *
                                </label>
                                <input
                                    type="number"
                                    required
                                    min="1"
                                    max={activePaymentDebt.remainingAmount}
                                    value={paymentForm.data.amount}
                                    onChange={(e) =>
                                        paymentForm.setData(
                                            'amount',
                                            Number(e.target.value),
                                        )
                                    }
                                    className="min-h-[38px] w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm font-bold text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                                />
                                <InputError
                                    className="mt-1"
                                    message={paymentForm.errors.amount}
                                />

                                <div className="mt-1.5 flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            paymentForm.setData(
                                                'amount',
                                                activePaymentDebt.remainingAmount,
                                            )
                                        }
                                        className="rounded bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100"
                                    >
                                        Lunasi Seluruh Sisa (
                                        {formatRupiah(
                                            activePaymentDebt.remainingAmount,
                                        )}
                                        )
                                    </button>
                                    {activePaymentDebt.remainingAmount >
                                        100000 && (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                paymentForm.setData(
                                                    'amount',
                                                    Math.round(
                                                        activePaymentDebt.remainingAmount /
                                                            2,
                                                    ),
                                                )
                                            }
                                            className="rounded bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-200"
                                        >
                                            Bayar 50%
                                        </button>
                                    )}
                                </div>
                            </div>

                            <div>
                                <label className="mb-1 block font-medium text-slate-700">
                                    Metode Pembayaran
                                </label>
                                <select
                                    value={paymentForm.data.payment_method}
                                    onChange={(e) =>
                                        paymentForm.setData(
                                            'payment_method',
                                            e.target.value as DebtPaymentMethod,
                                        )
                                    }
                                    className="min-h-[38px] w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 focus:border-emerald-600 focus:outline-none"
                                >
                                    <option value="cash">Tunai di Toko</option>
                                    <option value="transfer">
                                        Transfer Bank / QRIS
                                    </option>
                                </select>
                                <InputError
                                    className="mt-1"
                                    message={paymentForm.errors.payment_method}
                                />
                            </div>

                            <div>
                                <label className="mb-1 block font-medium text-slate-700">
                                    Catatan Pembayaran
                                </label>
                                <input
                                    type="text"
                                    value={paymentForm.data.note}
                                    onChange={(e) =>
                                        paymentForm.setData(
                                            'note',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="Misal: Pelunasan setelah timbang panen kentang"
                                    className="min-h-[38px] w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 focus:border-emerald-600 focus:outline-none"
                                />
                            </div>

                            <div className="flex items-center justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setActivePaymentDebt(null)}
                                    className="min-h-[38px] rounded-lg px-3.5 py-2 text-slate-600 hover:bg-slate-100"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={paymentForm.processing}
                                    className="min-h-[38px] rounded-lg bg-emerald-700 px-4 py-2 font-semibold text-white shadow-xs hover:bg-emerald-800 active:bg-emerald-900 disabled:opacity-60"
                                >
                                    {paymentForm.processing
                                        ? 'Menyimpan...'
                                        : 'Konfirmasi Pembayaran'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Payment History Modal */}
            {historyDebt && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-xs sm:p-4">
                    <div className="w-full max-w-md animate-in space-y-4 rounded-xl border border-slate-200 bg-white p-5 text-xs shadow-xl duration-150 zoom-in-95 fade-in">
                        <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                            <div>
                                <h3 className="text-sm font-bold text-slate-900">
                                    Riwayat Cicilan: {historyDebt.customerName}
                                </h3>
                                <p className="text-[11px] text-slate-500">
                                    No. Nota: {historyDebt.invoiceNumber}
                                    {historyDebt.cropType
                                        ? ` · ${historyDebt.cropType}`
                                        : ''}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setHistoryDebt(null)}
                                className="p-1 text-slate-400 hover:text-slate-600"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <div className="max-h-[300px] space-y-2 overflow-y-auto">
                            {historyDebt.payments.length === 0 ? (
                                <p className="py-6 text-center text-slate-400 italic">
                                    Belum ada pembayaran yang dicatat untuk bon
                                    ini.
                                </p>
                            ) : (
                                historyDebt.payments.map((payment) => (
                                    <div
                                        key={payment.id}
                                        className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 p-2.5"
                                    >
                                        <div>
                                            <div className="font-semibold text-slate-900">
                                                {formatRupiah(payment.amount)}
                                            </div>
                                            <div className="text-[11px] text-slate-500">
                                                {payment.date} ·{' '}
                                                {payment.paymentMethod ===
                                                'cash'
                                                    ? 'Tunai'
                                                    : 'Transfer'}
                                            </div>
                                            {payment.note && (
                                                <div className="text-[11px] text-slate-600 italic">
                                                    {payment.note}
                                                </div>
                                            )}
                                        </div>
                                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                                    </div>
                                ))
                            )}
                        </div>

                        <div className="flex justify-end pt-2">
                            <button
                                type="button"
                                onClick={() => setHistoryDebt(null)}
                                className="min-h-[38px] rounded-lg bg-slate-100 px-4 py-2 font-medium text-slate-800 hover:bg-slate-200"
                            >
                                Tutup
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
