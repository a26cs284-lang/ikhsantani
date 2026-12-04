import { Head, Link, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    Search,
    ShieldCheck,
    ShoppingCart,
    Sparkles,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { formatRupiah } from '@/lib/format';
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

    return (
        <div className="space-y-6">
            <Head title="Solusi Hama & Konsultasi" />

            {/* Header */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
                <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                    <div>
                        <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
                            <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
                            <span>
                                Panduan Solusi Hama &amp; Penyakit Tanaman
                                Cikajang
                            </span>
                        </div>
                        <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                            Konsultasi &amp; Rekomendasi Obat Tanaman
                        </h1>
                        <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                            Membantu {store.owner_name} &amp; karyawan
                            mencarikan produk kemasan pabrikan yang sesuai untuk
                            kendala tanaman petani.
                        </p>
                    </div>

                    <div className="max-w-xs shrink-0 rounded-lg border border-emerald-200/60 bg-emerald-50 p-3 text-xs text-slate-600">
                        <span className="mb-0.5 block font-semibold text-emerald-900">
                            Konsultasi Langsung Toko
                        </span>
                        <span>
                            Datang langsung ke toko atau WhatsApp Pak Usman:{' '}
                            <strong>{store.phone}</strong>
                        </span>
                    </div>
                </div>
            </div>

            {/* Filter & Search */}
            <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <div className="relative flex-1">
                        <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            value={searchProblem}
                            onChange={(e) => setSearchProblem(e.target.value)}
                            placeholder="Cari keluhan: daun gosong, ulat grayak, patek, kutu kebul..."
                            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm focus:border-emerald-600 focus:bg-white focus:outline-none"
                        />
                    </div>

                    <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto text-xs">
                        {crops.map((crop) => (
                            <button
                                key={crop}
                                type="button"
                                onClick={() => setSelectedCrop(crop)}
                                className={`rounded-lg px-3 py-1.5 font-medium whitespace-nowrap transition-colors ${
                                    selectedCrop === crop
                                        ? 'bg-emerald-700 text-white'
                                        : 'text-slate-600 hover:bg-slate-100'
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
                <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-slate-500">
                    <Sparkles className="mx-auto mb-2 h-8 w-8 text-slate-300" />
                    <p className="text-sm font-medium text-slate-700">
                        Belum ada panduan yang cocok dengan pencarian
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                        Coba kata kunci keluhan atau pilih komoditas
                        &quot;Semua&quot;.
                    </p>
                </div>
            ) : (
                <div className="space-y-4">
                    {filteredAdvisories.map((adv) => (
                        <div
                            key={adv.id}
                            className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-2xs transition-shadow hover:shadow-xs"
                        >
                            <div className="flex flex-col justify-between gap-2 border-b border-slate-100 pb-3 sm:flex-row sm:items-start">
                                <div>
                                    <div className="mb-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                                        <span className="font-semibold text-emerald-800">
                                            {adv.cropName}
                                        </span>
                                        <span aria-hidden="true">·</span>
                                        <span className="text-slate-600">
                                            {adv.problemType}
                                        </span>
                                    </div>
                                    <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                                        {adv.problemName}
                                    </h2>
                                    {adv.sourceName && (
                                        <p className="mt-1 text-xs text-slate-500">
                                            Sumber:{' '}
                                            {adv.sourceUrl &&
                                            /^https?:\/\//i.test(
                                                adv.sourceUrl,
                                            ) ? (
                                                <a
                                                    href={adv.sourceUrl}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="font-medium text-emerald-700 underline decoration-emerald-200 hover:text-emerald-900"
                                                >
                                                    {adv.sourceName}
                                                </a>
                                            ) : (
                                                <span className="font-medium text-slate-600">
                                                    {adv.sourceName}
                                                </span>
                                            )}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-4 text-xs md:grid-cols-2">
                                <div className="rounded-lg border border-amber-200/60 bg-amber-50/50 p-3">
                                    <span className="mb-1 flex items-center gap-1.5 font-bold text-amber-950">
                                        <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                                        <span>
                                            Gejala yang Dikeluhkan Petani:
                                        </span>
                                    </span>
                                    <p className="leading-relaxed text-slate-700">
                                        {adv.symptoms}
                                    </p>
                                </div>

                                <div className="rounded-lg border border-emerald-200/60 bg-emerald-50/50 p-3">
                                    <span className="mb-1 flex items-center gap-1.5 font-bold text-emerald-950">
                                        <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                                        <span>
                                            Catatan Penanganan &amp; Pencegahan:
                                        </span>
                                    </span>
                                    <p className="leading-relaxed text-slate-700">
                                        {adv.preventiveAdvice}
                                    </p>
                                </div>
                            </div>

                            <div>
                                <span className="mb-2.5 block text-xs font-bold text-slate-900">
                                    Produk Kemasan Rekomendasi di Toko{' '}
                                    {store.name}:
                                </span>

                                {adv.recommendedProducts.length === 0 ? (
                                    <p className="rounded-lg border border-dashed border-slate-200 bg-slate-50/70 px-3 py-2.5 text-xs text-slate-500">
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
                                                        className="flex flex-col justify-between rounded-lg border border-slate-200 bg-slate-50 p-3"
                                                    >
                                                        <div>
                                                            <div className="mb-1 flex items-start justify-between gap-1">
                                                                <span className="line-clamp-1 text-xs font-semibold text-slate-900">
                                                                    {
                                                                        product.name
                                                                    }
                                                                </span>
                                                                <span
                                                                    className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] ${
                                                                        isAvailable
                                                                            ? 'bg-emerald-100 text-emerald-800'
                                                                            : 'bg-rose-100 text-rose-800'
                                                                    }`}
                                                                >
                                                                    {isAvailable
                                                                        ? `Stok ${product.stock}`
                                                                        : 'Habis'}
                                                                </span>
                                                            </div>

                                                            <div className="text-[11px] text-slate-500">
                                                                {product.unit}
                                                            </div>
                                                        </div>

                                                        <div className="mt-3 flex items-center justify-between border-t border-slate-200/70 pt-2">
                                                            <span className="font-mono text-xs font-bold text-slate-900">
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
                                                                    className="flex items-center gap-1 rounded bg-emerald-700 px-2.5 py-1 text-[11px] font-semibold text-white shadow-2xs hover:bg-emerald-800"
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
