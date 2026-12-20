import { usePage } from '@inertiajs/react';
import { MessageCircle, Printer, X } from 'lucide-react';
import {
    GoldHairline,
    ModalPortal,
    luxuryStyles,
} from '@/components/luxury-ui';
import { buildWhatsAppUrl, formatRupiah } from '@/lib/format';
import type { Transaction } from '@/types';

type OfficialReceiptModalProps = {
    transaction: Transaction;
    onClose: () => void;
};

export function OfficialReceiptModal({
    transaction,
    onClose,
}: OfficialReceiptModalProps) {
    const { store } = usePage().props;

    const handleShareWhatsApp = () => {
        const itemsText = transaction.items
            .map(
                (item) =>
                    `- ${item.productName} (${item.quantity} ${item.unit}) = ${formatRupiah(item.subtotal)}`,
            )
            .join('\n');

        const paymentInfo =
            transaction.paymentMethod === 'debt'
                ? `*Metode:* Tempo / Utang Bon\n*DP Dibayar:* ${formatRupiah(transaction.amountPaid)}\n*Sisa Utang Tempo:* ${formatRupiah(transaction.debtAmount)}\n*Jatuh Tempo:* ${transaction.dueDate ?? '-'}`
                : transaction.paymentMethod === 'transfer'
                  ? `*Metode:* Transfer / QRIS (${formatRupiah(transaction.amountPaid)})`
                  : `*Metode:* Tunai Lunas (${formatRupiah(transaction.amountPaid)})`;

        const message = `*${store.name.toUpperCase()}*\n${store.address}\nTelp: ${store.phone}\n--------------------------------\n*No. Nota:* ${transaction.invoiceNumber}\n*Tanggal:* ${transaction.date}\n*Pelanggan:* ${transaction.customerName} (${transaction.customerVillage ?? '-'})\n--------------------------------\n*Rincian Belanja:*\n${itemsText}\n--------------------------------\n*TOTAL:* *${formatRupiah(transaction.totalAmount)}*\n${paymentInfo}\n--------------------------------\nHatur nuhun parantos balanja di IkhsanTani Cikajang.`;

        window.open(
            buildWhatsAppUrl(transaction.customerPhone, message),
            '_blank',
            'noopener,noreferrer',
        );
    };

    const paymentLabel =
        transaction.paymentMethod === 'debt'
            ? 'Tempo / Utang Bon'
            : transaction.paymentMethod === 'transfer'
              ? 'Transfer / QRIS'
              : 'Tunai';

    return (
        <ModalPortal>
            <div
                className={`print-modal-backdrop ${luxuryStyles.modalBackdrop}`}
            >
                <div className="print-modal-card relative my-auto flex max-h-[calc(100dvh-1.5rem)] w-full max-w-md animate-in flex-col overflow-hidden rounded-2xl border border-[#C8A96A]/35 bg-white text-slate-900 shadow-2xl duration-150 zoom-in-95 fade-in sm:max-h-[92dvh]">
                    <div className="no-print relative flex shrink-0 items-center justify-between border-b border-[#C8A96A]/25 bg-[#0B1B15] px-4 py-3.5 text-[#FAF7F0] sm:px-5">
                        <GoldHairline />
                        <span className="text-xs font-semibold tracking-[0.14em] text-[#E8D2A0] uppercase">
                            Bon Nota {store.name}
                        </span>
                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Tutup nota"
                            className="flex h-9 w-9 touch-manipulation items-center justify-center rounded-lg text-[#B6C2BC] hover:bg-white/10 hover:text-white"
                        >
                            <X className="h-5 w-5" />
                        </button>
                    </div>

                    <div className="scrollbar-paper min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain bg-white p-4 font-mono text-xs text-slate-900 sm:p-5">
                        <div className="border-b border-dashed border-slate-300 pb-3 text-center font-sans">
                            <h3 className="text-base font-bold text-slate-900">
                                {store.name.toUpperCase()}
                            </h3>
                            <p className="text-[11px] text-slate-600">
                                {store.address}
                            </p>
                            <p className="text-[11px] text-slate-500">
                                Telp/WA: {store.phone} ({store.owner_name})
                            </p>
                        </div>

                        <div className="space-y-1 border-b border-dashed border-slate-300 pb-2 text-[11px]">
                            <div className="flex justify-between gap-3">
                                <span className="shrink-0">No. Nota:</span>
                                <span className="text-right font-bold break-all">
                                    {transaction.invoiceNumber}
                                </span>
                            </div>
                            <div className="flex justify-between gap-3">
                                <span className="shrink-0">Tanggal:</span>
                                <span className="text-right">
                                    {transaction.date}
                                </span>
                            </div>
                            <div className="flex justify-between gap-3">
                                <span className="shrink-0">Pelanggan:</span>
                                <span className="text-right font-bold break-words">
                                    {transaction.customerName} (
                                    {transaction.customerVillage ?? 'Cikajang'})
                                </span>
                            </div>
                            <div className="flex justify-between gap-3">
                                <span className="shrink-0">Kasir:</span>
                                <span className="text-right break-words">
                                    {transaction.cashierName}
                                </span>
                            </div>
                        </div>

                        <div className="space-y-1.5 border-b border-dashed border-slate-300 pb-3">
                            {transaction.items.map((item) => (
                                <div key={item.id} className="space-y-0.5">
                                    <div className="font-semibold text-slate-900">
                                        {item.productName}
                                    </div>
                                    <div className="flex justify-between text-[11px] text-slate-500">
                                        <span>
                                            {item.quantity} x{' '}
                                            {formatRupiah(item.unitPrice)}
                                        </span>
                                        <span className="font-bold text-slate-900">
                                            {formatRupiah(item.subtotal)}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="space-y-1 text-xs">
                            <div className="flex justify-between text-sm font-bold text-slate-900">
                                <span>TOTAL:</span>
                                <span>
                                    {formatRupiah(transaction.totalAmount)}
                                </span>
                            </div>
                            <div className="flex justify-between text-slate-700">
                                <span>Metode:</span>
                                <span>{paymentLabel}</span>
                            </div>
                            <div className="flex justify-between text-slate-700">
                                <span>Bayar / DP:</span>
                                <span>
                                    {formatRupiah(transaction.amountPaid)}
                                </span>
                            </div>
                            {transaction.paymentMethod === 'debt' ? (
                                <div className="flex justify-between border-t border-slate-200 pt-1 font-bold text-rose-700">
                                    <span>Sisa Utang Tempo:</span>
                                    <span>
                                        {formatRupiah(transaction.debtAmount)}
                                    </span>
                                </div>
                            ) : (
                                <div className="flex justify-between border-t border-slate-200 pt-1 text-emerald-800">
                                    <span>Kembalian:</span>
                                    <span>
                                        {formatRupiah(
                                            Math.max(
                                                0,
                                                transaction.amountPaid -
                                                    transaction.totalAmount,
                                            ),
                                        )}
                                    </span>
                                </div>
                            )}
                            {transaction.dueDate && (
                                <div className="text-right text-[11px] text-amber-800">
                                    Jatuh Tempo: {transaction.dueDate}
                                </div>
                            )}
                        </div>

                        <div className="space-y-1 border-t border-dashed border-slate-300 pt-3 text-center font-sans text-[11px] text-slate-500">
                            <p>Terima kasih telah berbelanja di IkhsanTani.</p>
                            <p>
                                Semoga hasil panen berkah dan tanaman terbebas
                                dari hama.
                            </p>
                        </div>

                        <div className="no-print flex flex-col items-center gap-2 pt-2 sm:flex-row">
                            <button
                                type="button"
                                onClick={handleShareWhatsApp}
                                className="flex min-h-[40px] w-full touch-manipulation items-center justify-center gap-1.5 rounded-xl bg-gradient-to-b from-emerald-600 to-emerald-700 px-3 py-2.5 text-xs font-semibold text-white shadow-xs transition-all hover:from-emerald-700 hover:to-emerald-800 sm:flex-1"
                            >
                                <MessageCircle className="h-4 w-4" />
                                <span>Kirim ke WhatsApp</span>
                            </button>

                            <button
                                type="button"
                                onClick={() => window.print()}
                                className={`${luxuryStyles.goldBtn} min-h-[40px] w-full px-3 py-2.5 text-xs sm:flex-1`}
                            >
                                <Printer className="h-4 w-4" />
                                <span>Cetak Nota</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </ModalPortal>
    );
}
