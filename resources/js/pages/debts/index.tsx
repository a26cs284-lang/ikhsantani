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
import {
    GoldHairline,
    LuxuryPageHeader,
    ModalPortal,
    luxuryStyles,
} from '@/components/luxury-ui';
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

    const statusCounts = useMemo(
        () => ({
            all: debts.length,
            unpaid: debts.filter((d) => d.status === 'unpaid').length,
            partial: debts.filter((d) => d.status === 'partial').length,
            paid: debts.filter((d) => d.status === 'paid').length,
        }),
        [debts],
    );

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
        <div className="space-y-5 sm:space-y-6">
            <Head title="Buku Utang Petani" />

            {/* Signature Luxury Header */}
            <LuxuryPageHeader
                eyebrow="Piutang Usaha & Penagihan Panen"
                title="Buku Catatan Bon Petani"
                description="Digitalisasi buku bon kertas IkhsanTani agar catatan tempo terpantau rapi, transparan, dan mudah ditagih saat panen."
                actions={
                    <div className="rounded-xl border border-[#C8A96A]/30 bg-white/[0.06] px-4 py-2 text-xs backdrop-blur-md">
                        <span className="block text-[10px] tracking-[0.14em] text-[#C8A96A] uppercase">
                            Tingkat Pelunasan
                        </span>
                        <span className="font-mono text-base font-bold text-[#FAF7F0] tabular-nums">
                            {collectionRate}%{' '}
                            <span className="font-sans text-[11px] font-normal text-[#B6C2BC]">
                                terbayar
                            </span>
                        </span>
                    </div>
                }
            />

            {/* Luxury KPI Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div
                    className={`${luxuryStyles.card} p-5 hover:-translate-y-0.5`}
                >
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-rose-500/70 to-transparent"
                    />
                    <div className="mb-2 flex items-center justify-between text-xs font-semibold text-[#626A65] dark:text-[#9BA9A2]">
                        <span>Total Piutang Belum Lunas</span>
                        <div className="flex size-7 items-center justify-center rounded-lg border border-rose-500/20 bg-rose-500/10 text-rose-600 dark:text-rose-300">
                            <AlertCircle className="h-3.5 w-3.5" />
                        </div>
                    </div>
                    <div className="font-mono text-2xl font-bold text-rose-700 tabular-nums dark:text-rose-300">
                        {formatRupiah(summary.totalOutstanding)}
                    </div>
                    <div className="mt-2.5 border-t border-[#EFEAE0] pt-2 text-xs text-[#626A65] dark:border-white/10 dark:text-[#9BA9A2]">
                        Dari{' '}
                        <strong className="text-[#111815] dark:text-[#FAF7F0]">
                            {summary.activeDebtorsCount}
                        </strong>{' '}
                        petani di Cikajang
                    </div>
                </div>

                <div
                    className={`${luxuryStyles.card} p-5 hover:-translate-y-0.5`}
                >
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-emerald-600/65 to-transparent"
                    />
                    <div className="mb-2 flex items-center justify-between text-xs font-semibold text-[#626A65] dark:text-[#9BA9A2]">
                        <span>Total Piutang Terbayar</span>
                        <div className="flex size-7 items-center justify-center rounded-lg border border-emerald-700/20 bg-emerald-500/10 text-[#0F3327] dark:text-emerald-300">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                        </div>
                    </div>
                    <div className="font-mono text-2xl font-bold text-emerald-700 tabular-nums dark:text-emerald-300">
                        {formatRupiah(summary.totalPaid)}
                    </div>
                    <div className="mt-2.5 border-t border-[#EFEAE0] pt-2 text-xs text-[#626A65] dark:border-white/10 dark:text-[#9BA9A2]">
                        Kas masuk dari pelunasan bon
                    </div>
                </div>

                <div
                    className={`${luxuryStyles.card} p-5 hover:-translate-y-0.5`}
                >
                    <GoldHairline />
                    <div className="mb-2 flex items-center justify-between text-xs font-semibold text-[#626A65] dark:text-[#9BA9A2]">
                        <span>Total Nilai Keseluruhan Bon</span>
                        <div className="flex size-7 items-center justify-center rounded-lg border border-[#C8A96A]/30 bg-[#C8A96A]/12 text-[#7A6234] dark:text-[#E5C98E]">
                            <BookOpen className="h-3.5 w-3.5" />
                        </div>
                    </div>
                    <div className="font-mono text-2xl font-bold text-[#111815] tabular-nums dark:text-[#FAF7F0]">
                        {formatRupiah(summary.totalAllDebt)}
                    </div>
                    <div className="mt-2.5 space-y-1.5 border-t border-[#EFEAE0] pt-2 dark:border-white/10">
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EFEAE0] dark:bg-white/10">
                            <div
                                className="h-full rounded-full bg-gradient-to-r from-[#164234] to-[#C8A96A] transition-all duration-500 dark:from-emerald-400 dark:to-[#E5C98E]"
                                style={{ width: `${collectionRate}%` }}
                            />
                        </div>
                        <div className="text-xs text-[#626A65] dark:text-[#9BA9A2]">
                            Tingkat pelunasan:{' '}
                            <strong className="font-mono text-[#111815] dark:text-[#FAF7F0]">
                                {collectionRate}%
                            </strong>
                        </div>
                    </div>
                </div>
            </div>

            {/* Filter & Search */}
            <div className={`${luxuryStyles.card} p-3.5 sm:p-4`}>
                <GoldHairline />

                <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
                    <div className="relative flex-1">
                        <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#737B75] dark:text-[#9BA9A2]" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Cari nama petani, dusun (Cihideung, Simpang), komoditas, atau no. nota..."
                            className={`${luxuryStyles.input} min-h-[42px] py-2 pr-10 pl-10 text-base sm:min-h-[40px] sm:text-sm`}
                        />
                        {searchQuery && (
                            <button
                                type="button"
                                onClick={() => setSearchQuery('')}
                                aria-label="Hapus pencarian"
                                className="absolute top-1/2 right-2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-[#737B75] hover:bg-black/5 hover:text-[#111815] dark:text-[#9BA9A2] dark:hover:bg-white/10 dark:hover:text-white"
                            >
                                <X className="h-3.5 w-3.5" />
                            </button>
                        )}
                    </div>

                    <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5 text-xs">
                        {(
                            [
                                {
                                    id: 'all',
                                    label: 'Semua',
                                    count: statusCounts.all,
                                },
                                {
                                    id: 'unpaid',
                                    label: 'Belum Bayar',
                                    count: statusCounts.unpaid,
                                },
                                {
                                    id: 'partial',
                                    label: 'Dicicil',
                                    count: statusCounts.partial,
                                },
                                {
                                    id: 'paid',
                                    label: 'Lunas',
                                    count: statusCounts.paid,
                                },
                            ] as const
                        ).map((tab) => (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setStatusFilter(tab.id)}
                                className={`min-h-[38px] touch-manipulation rounded-xl px-3.5 py-1.5 font-medium whitespace-nowrap transition-all sm:min-h-[34px] ${
                                    statusFilter === tab.id
                                        ? 'bg-[#0B1B15] font-semibold text-[#FAF7F0] shadow-xs dark:border dark:border-[#C8A96A]/35 dark:bg-[#C8A96A]/20 dark:text-[#E8D2A0]'
                                        : 'bg-[#F5F1E8] text-[#4E5752] hover:text-[#111815] dark:bg-white/[0.04] dark:text-[#9BA9A2] dark:hover:text-[#FAF7F0]'
                                }`}
                            >
                                {tab.label} ({tab.count})
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* Mobile Card View */}
            <div className="block space-y-3 md:hidden">
                {filteredDebts.length === 0 ? (
                    <div className={`${luxuryStyles.card} p-8 text-center`}>
                        <BookOpen className="mx-auto mb-2 h-8 w-8 text-[#C8A96A]/60" />
                        <p className="text-sm font-semibold text-[#111815] dark:text-[#FAF7F0]">
                            Tidak ada catatan bon yang sesuai
                        </p>
                        <p className="mt-1 text-xs text-[#626A65] dark:text-[#9BA9A2]">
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
                                className={`${luxuryStyles.card} space-y-3 p-4`}
                            >
                                <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0">
                                        <h3 className="text-sm font-bold break-words text-[#111815] dark:text-[#FAF7F0]">
                                            {debt.customerName}
                                        </h3>
                                        <div className="mt-0.5 flex flex-wrap items-center gap-1 text-xs text-[#626A65] dark:text-[#9BA9A2]">
                                            <MapPin className="h-3 w-3 shrink-0 text-[#7A6234] dark:text-[#E5C98E]" />
                                            <span>
                                                {debt.customerVillage ??
                                                    'Cikajang'}
                                            </span>
                                            {debt.cropType && (
                                                <>
                                                    <span aria-hidden="true">
                                                        ·
                                                    </span>
                                                    <span className="font-medium text-[#0F3327] dark:text-emerald-300">
                                                        {debt.cropType}
                                                    </span>
                                                </>
                                            )}
                                        </div>
                                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[11px] text-[#737B75] dark:text-[#9BA9A2]">
                                            <span>{debt.invoiceNumber}</span>
                                            <span aria-hidden="true">·</span>
                                            <span>{debt.date}</span>
                                            {debt.customerPhone &&
                                                debt.customerPhone !== '-' && (
                                                    <>
                                                        <span aria-hidden="true">
                                                            ·
                                                        </span>
                                                        <span>
                                                            {debt.customerPhone}
                                                        </span>
                                                    </>
                                                )}
                                        </div>
                                    </div>

                                    <span
                                        className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                            isPaid
                                                ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300'
                                                : isPartial
                                                  ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                                                  : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                                        }`}
                                    >
                                        {isPaid
                                            ? 'Lunas'
                                            : isPartial
                                              ? 'Dicicil'
                                              : 'Belum Bayar'}
                                    </span>
                                </div>

                                {debt.notes && (
                                    <p className="rounded-xl border border-[#E5DFD2]/80 bg-[#FAF7F1] px-3 py-1.5 text-[11px] text-[#4E5752] italic dark:border-white/10 dark:bg-white/[0.03] dark:text-[#B6C2BC]">
                                        &quot;{debt.notes}&quot;
                                    </p>
                                )}

                                <div className="space-y-1.5">
                                    <div className="flex justify-between gap-2 text-[11px]">
                                        <span className="text-[#626A65] dark:text-[#9BA9A2]">
                                            Sisa Utang:
                                        </span>
                                        <span className="font-mono text-xs font-bold text-rose-700 tabular-nums dark:text-rose-300">
                                            {formatRupiah(debt.remainingAmount)}
                                        </span>
                                    </div>
                                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#EFEAE0] dark:bg-white/10">
                                        <div
                                            className="h-2 rounded-full bg-gradient-to-r from-[#164234] to-[#C8A96A] transition-all dark:from-emerald-400 dark:to-[#E5C98E]"
                                            style={{ width: `${pctPaid}%` }}
                                        />
                                    </div>
                                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 font-mono text-[10px] text-[#737B75] dark:text-[#9BA9A2]">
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

                                <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[#EFEAE0] pt-2.5 text-xs dark:border-white/10">
                                    <div className="flex items-center gap-1 text-[11px] text-[#626A65] dark:text-[#9BA9A2]">
                                        <Calendar className="h-3 w-3 shrink-0 text-[#7A6234] dark:text-[#E5C98E]" />
                                        <span>
                                            Tempo:{' '}
                                            <strong className="text-[#111815] dark:text-[#FAF7F0]">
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
                                                className={`${luxuryStyles.primaryBtn} min-h-[38px] touch-manipulation px-3.5 py-1.5 text-xs`}
                                            >
                                                Catat Bayar
                                            </button>
                                        )}

                                        <button
                                            type="button"
                                            onClick={() => setHistoryDebt(debt)}
                                            className={`${luxuryStyles.secondaryBtn} flex h-9 w-9 touch-manipulation items-center justify-center p-1.5`}
                                            title="Riwayat"
                                            aria-label={`Riwayat cicilan ${debt.customerName}`}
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
                                                    className="flex h-9 w-9 touch-manipulation items-center justify-center rounded-xl border border-emerald-700/20 bg-emerald-500/12 p-1.5 text-[#0F3327] transition-colors hover:bg-emerald-500/20 dark:border-emerald-400/25 dark:text-emerald-300"
                                                    title="Kirim WhatsApp"
                                                    aria-label={`Kirim pengingat WhatsApp ke ${debt.customerName}`}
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
            <div className={`${luxuryStyles.card} hidden md:block`}>
                <GoldHairline />

                <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-sm">
                        <thead>
                            <tr className={luxuryStyles.tableHeaderRow}>
                                <th className="px-4 py-3.5">
                                    Petani &amp; Lokasi
                                </th>
                                <th className="px-4 py-3.5">
                                    No. Bon &amp; Tanggal
                                </th>
                                <th className="px-4 py-3.5 text-right">
                                    Total Bon
                                </th>
                                <th className="px-4 py-3.5 text-right">
                                    Sudah Dibayar
                                </th>
                                <th className="px-4 py-3.5 text-right">
                                    Sisa Piutang
                                </th>
                                <th className="px-4 py-3.5">Jatuh Tempo</th>
                                <th className="px-4 py-3.5 text-center">
                                    Status
                                </th>
                                <th className="px-4 py-3.5 text-center">
                                    Aksi
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#EFEAE0] dark:divide-white/[0.07]">
                            {filteredDebts.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={8}
                                        className="py-12 text-center"
                                    >
                                        <BookOpen className="mx-auto mb-2 h-8 w-8 text-[#C8A96A]/60" />
                                        <p className="text-sm font-semibold text-[#111815] dark:text-[#FAF7F0]">
                                            Tidak ada catatan bon yang sesuai
                                        </p>
                                        <p className="mt-1 text-xs text-[#626A65] dark:text-[#9BA9A2]">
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
                                            className="transition-colors hover:bg-[#FAF7F1] dark:hover:bg-white/[0.03]"
                                        >
                                            <td className="px-4 py-3.5">
                                                <div className="font-semibold text-[#111815] dark:text-[#FAF7F0]">
                                                    {debt.customerName}
                                                </div>
                                                <div className="text-xs text-[#626A65] dark:text-[#9BA9A2]">
                                                    {debt.customerVillage ??
                                                        '-'}
                                                </div>
                                                {debt.cropType && (
                                                    <div className="mt-0.5 text-[11px] font-medium text-[#0F3327] dark:text-emerald-300">
                                                        {debt.cropType}
                                                    </div>
                                                )}
                                                {debt.customerPhone &&
                                                    debt.customerPhone !==
                                                        '-' && (
                                                        <div className="font-mono text-[11px] text-[#878E89]">
                                                            {debt.customerPhone}
                                                        </div>
                                                    )}
                                            </td>

                                            <td className="px-4 py-3.5 text-xs whitespace-nowrap">
                                                <span className="block font-mono font-medium text-[#111815] dark:text-[#FAF7F0]">
                                                    {debt.invoiceNumber}
                                                </span>
                                                <span className="text-[11px] text-[#626A65] dark:text-[#9BA9A2]">
                                                    {debt.date}
                                                </span>
                                                {debt.notes && (
                                                    <div
                                                        className="max-w-xs truncate text-[11px] text-[#626A65] italic dark:text-[#9BA9A2]"
                                                        title={debt.notes}
                                                    >
                                                        &quot;{debt.notes}&quot;
                                                    </div>
                                                )}
                                            </td>

                                            <td className="px-4 py-3.5 text-right font-mono text-xs whitespace-nowrap text-[#626A65] tabular-nums dark:text-[#B6C2BC]">
                                                {formatRupiah(debt.totalAmount)}
                                            </td>

                                            <td className="px-4 py-3.5 text-right font-mono text-xs font-semibold whitespace-nowrap text-emerald-700 tabular-nums dark:text-emerald-300">
                                                {formatRupiah(debt.paidAmount)}
                                            </td>

                                            <td className="px-4 py-3.5 text-right font-mono text-sm font-bold whitespace-nowrap tabular-nums">
                                                <span
                                                    className={
                                                        debt.remainingAmount > 0
                                                            ? 'text-rose-700 dark:text-rose-300'
                                                            : 'text-[#969D98]'
                                                    }
                                                >
                                                    {formatRupiah(
                                                        debt.remainingAmount,
                                                    )}
                                                </span>
                                            </td>

                                            <td className="px-4 py-3.5 text-xs whitespace-nowrap">
                                                <div className="flex items-center gap-1.5 text-[#2A322E] dark:text-[#DFDBD0]">
                                                    <Calendar className="h-3.5 w-3.5 text-[#7A6234] dark:text-[#E5C98E]" />
                                                    <span>
                                                        {debt.dueDate ?? '-'}
                                                    </span>
                                                </div>
                                            </td>

                                            <td className="px-4 py-3.5 text-center whitespace-nowrap">
                                                <span
                                                    className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                                        isPaid
                                                            ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300'
                                                            : isPartial
                                                              ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                                                              : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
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
                                                            className={`${luxuryStyles.primaryBtn} px-3 py-1.5 text-xs`}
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
                                                        className="rounded-lg p-1.5 text-[#626A65] transition-colors hover:bg-[#F2EDE2] hover:text-[#111815] dark:text-[#9BA9A2] dark:hover:bg-white/10 dark:hover:text-white"
                                                        title="Riwayat Cicilan"
                                                    >
                                                        <History className="h-4 w-4" />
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
                                                                className="rounded-lg p-1.5 text-emerald-700 transition-colors hover:bg-emerald-500/10 dark:text-emerald-300"
                                                                title="Kirim Pengingat WhatsApp"
                                                            >
                                                                <MessageCircle className="h-4 w-4" />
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
                <ModalPortal>
                    <div className={luxuryStyles.modalBackdrop}>
                        <div
                            className={`${luxuryStyles.modalCard} flex max-h-[calc(100dvh-1.5rem)] w-full max-w-md animate-in flex-col text-xs duration-150 zoom-in-95 fade-in sm:max-h-[90dvh]`}
                        >
                            <GoldHairline />

                            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#EFEAE0] px-4 py-3.5 sm:px-5 sm:py-4 dark:border-white/10">
                                <div className="min-w-0">
                                    <h3 className="text-sm font-bold text-[#111815] dark:text-[#FAF7F0]">
                                        Catat Pembayaran Bon Petani
                                    </h3>
                                    <p className="truncate text-[11px] text-[#626A65] dark:text-[#9BA9A2]">
                                        {activePaymentDebt.customerName} (
                                        {activePaymentDebt.invoiceNumber})
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setActivePaymentDebt(null)}
                                    aria-label="Tutup modal pembayaran"
                                    className="flex h-9 w-9 shrink-0 touch-manipulation items-center justify-center rounded-lg text-[#737B75] hover:bg-black/5 hover:text-[#111815] dark:text-[#9BA9A2] dark:hover:bg-white/10 dark:hover:text-white"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>

                            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-4 sm:p-5">
                                <div
                                    className={`${luxuryStyles.subCard} space-y-1.5 p-3.5 font-mono`}
                                >
                                    <div className="flex justify-between gap-2 text-[#626A65] dark:text-[#9BA9A2]">
                                        <span>Total Bon Awal:</span>
                                        <span>
                                            {formatRupiah(
                                                activePaymentDebt.totalAmount,
                                            )}
                                        </span>
                                    </div>
                                    <div className="flex justify-between gap-2 text-[#626A65] dark:text-[#9BA9A2]">
                                        <span>Sudah Dibayar:</span>
                                        <span className="text-emerald-700 dark:text-emerald-300">
                                            {formatRupiah(
                                                activePaymentDebt.paidAmount,
                                            )}
                                        </span>
                                    </div>
                                    <div className="flex justify-between gap-2 border-t border-[#E5DFD2] pt-1.5 text-sm font-bold text-rose-700 dark:border-white/10 dark:text-rose-300">
                                        <span>Sisa Piutang Saat Ini:</span>
                                        <span>
                                            {formatRupiah(
                                                activePaymentDebt.remainingAmount,
                                            )}
                                        </span>
                                    </div>
                                </div>

                                <form
                                    id="debt-payment-form"
                                    onSubmit={handleRecordPayment}
                                    className="space-y-3"
                                >
                                    <div>
                                        <label className="mb-1 block font-medium text-[#2A322E] dark:text-[#DFDBD0]">
                                            Nominal Pembayaran Diterima (Rp) *
                                        </label>
                                        <input
                                            type="number"
                                            inputMode="numeric"
                                            required
                                            min="1"
                                            max={
                                                activePaymentDebt.remainingAmount
                                            }
                                            value={paymentForm.data.amount}
                                            onChange={(e) =>
                                                paymentForm.setData(
                                                    'amount',
                                                    Number(e.target.value),
                                                )
                                            }
                                            className={`${luxuryStyles.input} min-h-[42px] px-3 py-2 font-mono text-base font-bold sm:min-h-[38px] sm:text-sm`}
                                        />
                                        <InputError
                                            className="mt-1"
                                            message={paymentForm.errors.amount}
                                        />

                                        <div className="mt-2 flex flex-wrap items-center gap-2">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    paymentForm.setData(
                                                        'amount',
                                                        activePaymentDebt.remainingAmount,
                                                    )
                                                }
                                                className="min-h-[36px] touch-manipulation rounded-lg border border-emerald-700/20 bg-emerald-500/12 px-3 py-1.5 text-[11px] font-semibold text-[#0F3327] transition-colors hover:bg-emerald-500/20 sm:min-h-0 sm:px-2.5 sm:py-1 dark:border-emerald-400/25 dark:text-emerald-300"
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
                                                    className={`${luxuryStyles.secondaryBtn} min-h-[36px] touch-manipulation px-3 py-1.5 text-[11px] sm:min-h-0 sm:px-2.5 sm:py-1`}
                                                >
                                                    Bayar 50%
                                                </button>
                                            )}
                                        </div>
                                    </div>

                                    <div>
                                        <label className="mb-1 block font-medium text-[#2A322E] dark:text-[#DFDBD0]">
                                            Metode Pembayaran
                                        </label>
                                        <select
                                            value={
                                                paymentForm.data.payment_method
                                            }
                                            onChange={(e) =>
                                                paymentForm.setData(
                                                    'payment_method',
                                                    e.target
                                                        .value as DebtPaymentMethod,
                                                )
                                            }
                                            className={`${luxuryStyles.input} min-h-[42px] px-3 py-2 text-base sm:min-h-[38px] sm:text-xs`}
                                        >
                                            <option
                                                value="cash"
                                                className="dark:bg-[#111715]"
                                            >
                                                Tunai di Toko
                                            </option>
                                            <option
                                                value="transfer"
                                                className="dark:bg-[#111715]"
                                            >
                                                Transfer Bank / QRIS
                                            </option>
                                        </select>
                                        <InputError
                                            className="mt-1"
                                            message={
                                                paymentForm.errors
                                                    .payment_method
                                            }
                                        />
                                    </div>

                                    <div>
                                        <label className="mb-1 block font-medium text-[#2A322E] dark:text-[#DFDBD0]">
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
                                            className={`${luxuryStyles.input} min-h-[42px] px-3 py-2 text-base sm:min-h-[38px] sm:text-xs`}
                                        />
                                    </div>
                                </form>
                            </div>

                            <div className="flex shrink-0 items-center justify-end gap-2 border-t border-[#EFEAE0] bg-[#FAF7F1]/85 px-4 py-3 sm:px-5 sm:py-3.5 dark:border-white/10 dark:bg-white/[0.03]">
                                <button
                                    type="button"
                                    onClick={() => setActivePaymentDebt(null)}
                                    className={`${luxuryStyles.secondaryBtn} min-h-[42px] shrink-0 px-4 py-2 sm:min-h-[38px]`}
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    form="debt-payment-form"
                                    disabled={paymentForm.processing}
                                    className={`${luxuryStyles.primaryBtn} min-h-[42px] flex-1 px-4 py-2 whitespace-nowrap sm:min-h-[38px] sm:flex-none sm:px-5`}
                                >
                                    {paymentForm.processing
                                        ? 'Menyimpan...'
                                        : 'Konfirmasi Pembayaran'}
                                </button>
                            </div>
                        </div>
                    </div>
                </ModalPortal>
            )}

            {/* Payment History Modal */}
            {historyDebt && (
                <ModalPortal>
                    <div className={luxuryStyles.modalBackdrop}>
                        <div
                            className={`${luxuryStyles.modalCard} flex max-h-[calc(100dvh-1.5rem)] w-full max-w-md animate-in flex-col text-xs duration-150 zoom-in-95 fade-in sm:max-h-[90dvh]`}
                        >
                            <GoldHairline />

                            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#EFEAE0] px-4 py-3.5 sm:px-5 sm:py-4 dark:border-white/10">
                                <div className="min-w-0">
                                    <h3 className="truncate text-sm font-bold text-[#111815] dark:text-[#FAF7F0]">
                                        Riwayat Cicilan:{' '}
                                        {historyDebt.customerName}
                                    </h3>
                                    <p className="truncate text-[11px] text-[#626A65] dark:text-[#9BA9A2]">
                                        No. Nota: {historyDebt.invoiceNumber}
                                        {historyDebt.cropType
                                            ? ` · ${historyDebt.cropType}`
                                            : ''}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setHistoryDebt(null)}
                                    aria-label="Tutup riwayat cicilan"
                                    className="flex h-9 w-9 shrink-0 touch-manipulation items-center justify-center rounded-lg text-[#737B75] hover:bg-black/5 hover:text-[#111815] dark:text-[#9BA9A2] dark:hover:bg-white/10 dark:hover:text-white"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>

                            <div className="min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain p-4 sm:p-5">
                                {historyDebt.payments.length === 0 ? (
                                    <p className="py-6 text-center text-[#626A65] italic dark:text-[#9BA9A2]">
                                        Belum ada pembayaran yang dicatat untuk
                                        bon ini.
                                    </p>
                                ) : (
                                    historyDebt.payments.map((payment) => (
                                        <div
                                            key={payment.id}
                                            className={`${luxuryStyles.subCard} flex items-center justify-between gap-2 p-3`}
                                        >
                                            <div>
                                                <div className="font-mono font-bold text-[#111815] dark:text-[#FAF7F0]">
                                                    {formatRupiah(
                                                        payment.amount,
                                                    )}
                                                </div>
                                                <div className="text-[11px] text-[#626A65] dark:text-[#9BA9A2]">
                                                    {payment.date} ·{' '}
                                                    {payment.paymentMethod ===
                                                    'cash'
                                                        ? 'Tunai'
                                                        : 'Transfer'}
                                                </div>
                                                {payment.note && (
                                                    <div className="text-[11px] text-[#4E5752] italic dark:text-[#B6C2BC]">
                                                        {payment.note}
                                                    </div>
                                                )}
                                            </div>
                                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                                        </div>
                                    ))
                                )}
                            </div>

                            <div className="flex shrink-0 justify-end border-t border-[#EFEAE0] px-5 py-3.5 dark:border-white/10">
                                <button
                                    type="button"
                                    onClick={() => setHistoryDebt(null)}
                                    className={`${luxuryStyles.secondaryBtn} min-h-[40px] w-full px-4 py-2 sm:min-h-[38px] sm:w-auto`}
                                >
                                    Tutup
                                </button>
                            </div>
                        </div>
                    </div>
                </ModalPortal>
            )}
        </div>
    );
}
