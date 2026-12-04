import { Head, Link, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    MessageCircle,
    Search,
    ShieldCheck,
    ShoppingCart,
    Sparkles,
    X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
    GoldHairline,
    LuxuryPageHeader,
    luxuryStyles,
} from '@/components/luxury-ui';
import { buildWhatsAppUrl, formatRupiah } from '@/lib/format';
import pos from '@/routes/pos';
import type { CropAdvisory } from '@/types';

type AdvisoriesIndexProps = {
    advisories: CropAdvisory[];
    cropOptions: string[];
};

export default function AdvisoriesIndex({
    advisories,
    cropOptions,
}: AdvisoriesIndexProps) {
    const { store } = usePage().props;

    const [selectedCrop, setSelectedCrop] = useState<string>('Semua');
    const [searchProblem, setSearchProblem] = useState<string>('');

    const crops = useMemo(() => ['Semua', ...cropOptions], [cropOptions]);

    const filteredAdvisories = useMemo(() => {
        const keyword = searchProblem.trim().toLowerCase();

        return advisories.filter((adv) => {
            const matchCrop =
                selectedCrop === 'Semua' || adv.cropName.includes(selectedCrop);

            const matchText =
                keyword === '' ||
                adv.problemName.toLowerCase().includes(keyword) ||
                adv.symptoms.toLowerCase().includes(keyword) ||
                adv.cropName.toLowerCase().includes(keyword) ||
                adv.recommendedProducts.some(
                    (p) =>
                        p.name.toLowerCase().includes(keyword) ||
                        (p.activeIngredient ?? '')
                            .toLowerCase()
                            .includes(keyword),
                );

            return matchCrop && matchText;
        });
    }, [advisories, selectedCrop, searchProblem]);

    const consultationHref = buildWhatsAppUrl(
        store.phone,
        `Sampurasun Pak Usman (${store.name}), saya mau konsultasi penanganan kendala tanaman petani.`,
    );

    return (
        <div className="space-y-6">
            <Head title="Solusi Hama & Konsultasi" />

            {/* Signature Luxury Header */}
            <LuxuryPageHeader
                eyebrow="Panduan Solusi Hama & Penyakit Cikajang"
                title="Konsultasi & Rekomendasi Obat Tanaman"
                description={`Membantu ${store.owner_name} & karyawan mencarikan produk kemasan pabrikan yang sesuai untuk kendala tanaman petani.`}
                actions={
                    <a
                        href={consultationHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex min-h-[42px] items-center gap-2.5 rounded-xl border border-[#C8A96A]/35 bg-white/[0.06] px-4 py-2 text-xs text-[#F5F2EB] backdrop-blur-md transition-colors hover:border-[#C8A96A]/65 hover:bg-white/[0.1]"
                    >
                        <MessageCircle className="h-4 w-4 shrink-0 text-[#E5C98E]" />
                        <div>
                            <span className="block text-[10px] tracking-[0.12em] text-[#E5C98E] uppercase">
                                Konsultasi Langsung
                            </span>
                            <span className="font-mono font-semibold text-[#FAF7F0]">
                                WhatsApp Pak Usman: {store.phone}
                            </span>
                        </div>
                    </a>
                }
            />

            {/* Filter & Search */}
            <div className={`${luxuryStyles.card} p-3.5 sm:p-4`}>
                <GoldHairline />

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <div className="relative flex-1">
                        <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#737B75] dark:text-[#9BA9A2]" />
                        <input
                            type="text"
                            value={searchProblem}
                            onChange={(e) => setSearchProblem(e.target.value)}
                            placeholder="Cari keluhan: daun gosong, ulat grayak, patek, kutu kebul..."
                            className={`${luxuryStyles.input} min-h-[42px] py-2 pr-10 pl-10 text-base sm:min-h-[40px] sm:text-sm`}
                        />
                        {searchProblem && (
                            <button
                                type="button"
                                onClick={() => setSearchProblem('')}
                                aria-label="Hapus pencarian"
                                className="absolute top-1/2 right-2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-[#737B75] hover:bg-black/5 hover:text-[#111815] dark:text-[#9BA9A2] dark:hover:bg-white/10 dark:hover:text-white"
                            >
                                <X className="h-3.5 w-3.5" />
                            </button>
                        )}
                    </div>

                    <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5 text-xs">
                        {crops.map((crop) => (
                            <button
                                key={crop}
                                type="button"
                                onClick={() => setSelectedCrop(crop)}
                                className={`min-h-[38px] touch-manipulation rounded-xl px-3.5 py-1.5 font-medium whitespace-nowrap transition-all sm:min-h-[34px] ${
                                    selectedCrop === crop
                                        ? 'bg-[#0B1B15] font-semibold text-[#FAF7F0] shadow-xs dark:border dark:border-[#C8A96A]/35 dark:bg-[#C8A96A]/20 dark:text-[#E8D2A0]'
                                        : 'bg-[#F5F1E8] text-[#4E5752] hover:text-[#111815] dark:bg-white/[0.04] dark:text-[#9BA9A2] dark:hover:text-[#FAF7F0]'
                                }`}
                            >
                                {crop}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* Advisory Cards List */}
            {filteredAdvisories.length === 0 ? (
                <div className={`${luxuryStyles.card} p-10 text-center`}>
                    <Sparkles className="mx-auto mb-2.5 h-8 w-8 text-[#C8A96A]/60" />
                    <p className="text-sm font-semibold text-[#111815] dark:text-[#FAF7F0]">
                        Belum ada panduan yang cocok dengan pencarian
                    </p>
                    <p className="mt-1 text-xs text-[#626A65] dark:text-[#9BA9A2]">
                        Coba kata kunci keluhan atau pilih komoditas
                        &quot;Semua&quot;.
                    </p>
                </div>
            ) : (
                <div className="space-y-4">
                    {filteredAdvisories.map((adv) => (
                        <div
                            key={adv.id}
                            className={`${luxuryStyles.card} space-y-4 p-5 hover:border-[#C8A96A]/55 sm:p-6`}
                        >
                            <GoldHairline />

                            <div className="flex flex-col justify-between gap-2 border-b border-[#EFEAE0] pb-3.5 sm:flex-row sm:items-start dark:border-white/10">
                                <div>
                                    <div className="mb-1.5 flex flex-wrap items-center gap-2 text-xs">
                                        <span className="rounded-full border border-[#C8A96A]/35 bg-[#C8A96A]/12 px-2.5 py-0.5 text-[11px] font-semibold text-[#7A6234] dark:text-[#E5C98E]">
                                            {adv.cropName}
                                        </span>
                                        <span className="text-[#626A65] dark:text-[#9BA9A2]">
                                            {adv.problemType}
                                        </span>
                                    </div>
                                    <h2 className="text-base font-bold text-[#111815] sm:text-lg dark:text-[#FAF7F0]">
                                        {adv.problemName}
                                    </h2>
                                    {adv.sourceName && (
                                        <p className="mt-1 text-xs text-[#626A65] dark:text-[#9BA9A2]">
                                            Sumber:{' '}
                                            {adv.sourceUrl &&
                                            /^https?:\/\//i.test(
                                                adv.sourceUrl,
                                            ) ? (
                                                <a
                                                    href={adv.sourceUrl}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="font-medium text-[#0F3327] underline decoration-[#C8A96A]/60 hover:text-[#164234] dark:text-[#E5C98E]"
                                                >
                                                    {adv.sourceName}
                                                </a>
                                            ) : (
                                                <span className="font-medium text-[#2A322E] dark:text-[#DFDBD0]">
                                                    {adv.sourceName}
                                                </span>
                                            )}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-4 text-xs md:grid-cols-2">
                                <div className="rounded-xl border border-amber-500/25 bg-amber-500/8 p-3.5 dark:border-amber-400/25 dark:bg-amber-400/10">
                                    <span className="mb-1.5 flex items-center gap-1.5 font-bold text-amber-900 dark:text-amber-200">
                                        <AlertTriangle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-300" />
                                        <span>
                                            Gejala yang Dikeluhkan Petani:
                                        </span>
                                    </span>
                                    <p className="leading-relaxed text-[#2A322E] dark:text-[#DFDBD0]">
                                        {adv.symptoms}
                                    </p>
                                </div>

                                <div className="rounded-xl border border-emerald-700/20 bg-emerald-500/8 p-3.5 dark:border-emerald-400/25 dark:bg-emerald-400/10">
                                    <span className="mb-1.5 flex items-center gap-1.5 font-bold text-[#0F3327] dark:text-emerald-200">
                                        <ShieldCheck className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-300" />
                                        <span>
                                            Catatan Penanganan &amp; Pencegahan:
                                        </span>
                                    </span>
                                    <p className="leading-relaxed text-[#2A322E] dark:text-[#DFDBD0]">
                                        {adv.preventiveAdvice}
                                    </p>
                                </div>
                            </div>

                            <div>
                                <span className="mb-2.5 block text-xs font-bold text-[#111815] dark:text-[#FAF7F0]">
                                    Produk Kemasan Rekomendasi di {store.name}:
                                </span>

                                {adv.recommendedProducts.length === 0 ? (
                                    <p className="rounded-xl border border-dashed border-[#DFD8CA] bg-[#FAF7F1] px-3.5 py-2.5 text-xs text-[#626A65] dark:border-white/15 dark:bg-white/[0.02] dark:text-[#9BA9A2]">
                                        Belum ada produk toko yang ditautkan
                                        untuk kendala ini.
                                    </p>
                                ) : (
                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                        {adv.recommendedProducts.map(
                                            (product) => {
                                                const isAvailable =
                                                    product.stock > 0;

                                                return (
                                                    <div
                                                        key={product.id}
                                                        className={`${luxuryStyles.subCard} flex flex-col justify-between p-3.5 hover:border-[#C8A96A]/55`}
                                                    >
                                                        <div>
                                                            <div className="mb-1 flex items-start justify-between gap-2">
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
                                                                {product.unit}
                                                            </div>
                                                        </div>

                                                        <div className="mt-3 flex items-center justify-between border-t border-[#EFEAE0] pt-2.5 dark:border-white/10">
                                                            <span className="font-mono text-xs font-bold text-[#111815] dark:text-[#FAF7F0]">
                                                                {formatRupiah(
                                                                    product.sellingPrice,
                                                                )}
                                                            </span>

                                                            {isAvailable && (
                                                                <Link
                                                                    href={pos.index(
                                                                        {
                                                                            query: {
                                                                                add_product:
                                                                                    product.id,
                                                                            },
                                                                        },
                                                                    )}
                                                                    className={`${luxuryStyles.primaryBtn} min-h-[36px] touch-manipulation px-3 py-1.5 text-xs sm:min-h-0 sm:px-2.5 sm:text-[11px]`}
                                                                >
                                                                    <ShoppingCart className="h-3 w-3" />
                                                                    <span>
                                                                        Ke Kasir
                                                                    </span>
                                                                </Link>
                                                            )}
                                                        </div>
                                                    </div>
                                                );
                                            },
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
