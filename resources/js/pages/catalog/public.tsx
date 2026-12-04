import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    CheckCircle2,
    Clock,
    MapPin,
    MessageCircle,
    Search,
    ShieldCheck,
    Sparkles,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { IkhsanTaniNavbar } from '@/components/ikhsan-tani-navbar';
import { buildWhatsAppUrl, formatRupiah } from '@/lib/format';
import { dashboard, login } from '@/routes';
import type { ProductCategory, PublicProduct } from '@/types';

type PublicCatalogProps = {
    products: PublicProduct[];
    categories: ProductCategory[];
};

export default function PublicCatalog({
    products,
    categories,
}: PublicCatalogProps) {
    const { auth, store } = usePage().props;
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCategory, setSelectedCategory] = useState<string>('Semua');

    const categoryTabs = useMemo(() => ['Semua', ...categories], [categories]);

    const filteredProducts = useMemo(() => {
        const keyword = searchQuery.trim().toLowerCase();

        return products.filter((product) => {
            const matchSearch =
                keyword === '' ||
                product.name.toLowerCase().includes(keyword) ||
                (product.activeIngredient ?? '')
                    .toLowerCase()
                    .includes(keyword) ||
                (product.targetPests ?? '').toLowerCase().includes(keyword);

            const matchCategory =
                selectedCategory === 'Semua' ||
                product.category === selectedCategory;

            return matchSearch && matchCategory;
        });
    }, [products, searchQuery, selectedCategory]);

    const sendWhatsAppOrder = (product?: PublicProduct) => {
        const message = product
            ? `Sampurasun Pak Usman, saya petani dari Cikajang mau tanya stok dan pesan obat/pupuk *${product.name}* (${product.unit}) dengan harga ${formatRupiah(product.sellingPrice)}. Apakah barangnya siap di toko? Hatur nuhun.`
            : `Sampurasun Pak Usman (${store.name}), saya mau konsultasi masalah hama dan pemupukan untuk kebun saya di Cikajang. Mohon info rekomendasinya. Hatur nuhun.`;

        window.open(
            buildWhatsAppUrl(store.phone, message),
            '_blank',
            'noopener,noreferrer',
        );
    };

    return (
        <div className="flex min-h-screen flex-col bg-slate-50/70 font-sans text-slate-900">
            <Head title="Katalog Obat Tanaman & Pupuk" />

            <IkhsanTaniNavbar mode="public" />

            <main className="mx-auto w-full max-w-7xl flex-1 px-3.5 py-5 pb-24 sm:px-6 sm:pb-10 lg:px-8">
                <div className="space-y-10 pb-6">
                    {/* Hero Section */}
                    <section className="relative overflow-hidden rounded-2xl bg-gradient-to-b from-emerald-900 via-emerald-800 to-emerald-900 p-6 text-white shadow-lg sm:p-10">
                        <div className="relative z-10 max-w-3xl space-y-4">
                            <div className="inline-flex items-center gap-2 rounded-md border border-emerald-700/50 bg-emerald-950/60 px-3 py-1 text-xs font-semibold text-emerald-200">
                                <span>
                                    Toko Sarana Pertanian Terpercaya Cikajang
                                </span>
                                <span aria-hidden="true">·</span>
                                <span>Berdiri &gt; 5 Tahun</span>
                            </div>

                            <h1 className="text-2xl leading-tight font-extrabold tracking-tight text-white sm:text-4xl">
                                {store.name}
                            </h1>

                            <p className="max-w-2xl text-sm leading-relaxed text-emerald-100/90 sm:text-base">
                                Menyediakan kebutuhan obat hama, fungisida
                                antraknosa/busuk daun, herbisida, serta pupuk
                                NPK &amp; daun berkualitas untuk petani kentang,
                                kol, tomat, dan cabai di Cikajang Garut.
                            </p>

                            <div className="flex flex-wrap items-center gap-4 pt-2 text-xs text-emerald-200">
                                <div className="flex items-center gap-1.5">
                                    <MapPin className="h-4 w-4 shrink-0 text-emerald-300" />
                                    <span>{store.address}</span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <Clock className="h-4 w-4 shrink-0 text-emerald-300" />
                                    <span>{store.business_hours}</span>
                                </div>
                            </div>

                            <div className="flex flex-col items-stretch gap-2.5 pt-3 sm:flex-row sm:items-center">
                                <button
                                    type="button"
                                    onClick={() => sendWhatsAppOrder()}
                                    className="flex min-h-[44px] w-full touch-manipulation items-center justify-center gap-2 rounded-lg bg-emerald-500 px-5 py-3 text-xs font-bold text-slate-950 shadow-md transition-colors hover:bg-emerald-400 active:bg-emerald-600 sm:w-auto sm:text-sm"
                                >
                                    <MessageCircle className="h-4 w-4" />
                                    <span>Konsultasi Hama via WhatsApp</span>
                                </button>

                                <Link
                                    href={auth.user ? dashboard() : login()}
                                    className="flex min-h-[44px] w-full touch-manipulation items-center justify-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-4 py-3 text-xs font-semibold text-white transition-colors hover:bg-white/20 active:bg-white/30 sm:w-auto sm:text-sm"
                                >
                                    <span>
                                        {auth.user
                                            ? 'Buka Dashboard Toko'
                                            : 'Login Pemilik / Kasir Toko'}
                                    </span>
                                    <ArrowRight className="h-3.5 w-3.5" />
                                </Link>
                            </div>
                        </div>
                    </section>

                    {/* Trust & Guarantee Cards */}
                    <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
                            <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                                <ShieldCheck className="h-5 w-5" />
                            </div>
                            <h3 className="mb-1 text-sm font-bold text-slate-900">
                                Produk Asli &amp; Resmi
                            </h3>
                            <p className="text-xs leading-relaxed text-slate-500">
                                Menjamin keaslian pestisida dan pupuk pabrikan
                                terkemuka (Bayer, Syngenta, Petrokimia, YARA)
                                langsung dari distributor resmi.
                            </p>
                        </div>

                        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
                            <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                                <Sparkles className="h-5 w-5" />
                            </div>
                            <h3 className="mb-1 text-sm font-bold text-slate-900">
                                Konsultasi Hama Langsung
                            </h3>
                            <p className="text-xs leading-relaxed text-slate-500">
                                Bingung tanaman layu atau daun bolong? Datang
                                langsung dan bawa contoh daun, Pak Usman siap
                                merekomendasikan obat yang pas.
                            </p>
                        </div>

                        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
                            <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                                <CheckCircle2 className="h-5 w-5" />
                            </div>
                            <h3 className="mb-1 text-sm font-bold text-slate-900">
                                Harga Transparan &amp; Wajar
                            </h3>
                            <p className="text-xs leading-relaxed text-slate-500">
                                Harga eceran dan grosir sarana pertanian
                                tercatat rapi dalam sistem digital. Bebas ragu
                                dan selalu terupdate.
                            </p>
                        </div>
                    </section>

                    {/* Live Product Catalog for Farmers */}
                    <section className="space-y-4">
                        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                            <div>
                                <h2 className="text-xl font-bold tracking-tight text-slate-900">
                                    Katalog Obat &amp; Pupuk Siap di Toko
                                </h2>
                                <p className="text-xs text-slate-500">
                                    Cek harga sarana pertanian sebelum datang ke
                                    toko di Cihideung Sasak Cikajang.
                                </p>
                            </div>

                            <span className="font-mono text-xs text-slate-500">
                                {filteredProducts.length} Produk Tersedia
                            </span>
                        </div>

                        <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs">
                            <div className="relative">
                                <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) =>
                                        setSearchQuery(e.target.value)
                                    }
                                    placeholder="Cari obat tanaman (Antracol, Prevathon, NPK, Gramoxone)..."
                                    className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm transition-colors focus:border-emerald-600 focus:bg-white focus:outline-none"
                                />
                            </div>

                            <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
                                {categoryTabs.map((category) => (
                                    <button
                                        key={category}
                                        type="button"
                                        onClick={() =>
                                            setSelectedCategory(category)
                                        }
                                        className={`rounded-lg px-3 py-1.5 font-medium whitespace-nowrap transition-colors ${
                                            selectedCategory === category
                                                ? 'bg-emerald-700 text-white'
                                                : 'text-slate-600 hover:bg-slate-100'
                                        }`}
                                    >
                                        {category}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {filteredProducts.length === 0 ? (
                            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-slate-500">
                                <p className="text-sm font-semibold text-slate-700">
                                    Tidak ada produk yang cocok dengan pencarian
                                </p>
                                <p className="mt-1 text-xs text-slate-400">
                                    Coba kata kunci lain atau pilih kategori
                                    &quot;Semua&quot;.
                                </p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                {filteredProducts.map((product) => {
                                    const isAvailable = product.stock > 0;

                                    return (
                                        <div
                                            key={product.id}
                                            className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-2xs transition-all hover:border-emerald-300 hover:shadow-xs"
                                        >
                                            <div>
                                                <div className="mb-1 flex items-start justify-between gap-1">
                                                    <span className="text-sm font-bold text-slate-900">
                                                        {product.name}
                                                    </span>
                                                    <span
                                                        className={`shrink-0 rounded px-2 py-0.5 font-mono text-[10px] font-medium ${
                                                            isAvailable
                                                                ? 'bg-emerald-50 text-emerald-800'
                                                                : 'bg-rose-50 text-rose-700'
                                                        }`}
                                                    >
                                                        {isAvailable
                                                            ? 'Stok Ada'
                                                            : 'Habis'}
                                                    </span>
                                                </div>

                                                <div className="mb-2 text-xs text-slate-500">
                                                    {product.category} ·{' '}
                                                    {product.unit}
                                                </div>

                                                {product.activeIngredient && (
                                                    <div className="mb-2 rounded border border-emerald-100 bg-emerald-50/60 p-2 text-xs text-emerald-900">
                                                        <span className="font-semibold">
                                                            Bahan Aktif:
                                                        </span>{' '}
                                                        {
                                                            product.activeIngredient
                                                        }
                                                    </div>
                                                )}

                                                {product.targetPests && (
                                                    <div className="text-[11px] text-slate-600">
                                                        <span className="font-medium text-slate-800">
                                                            Sasaran:
                                                        </span>{' '}
                                                        {product.targetPests}
                                                    </div>
                                                )}
                                            </div>

                                            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                                                <div>
                                                    <span className="block text-[11px] text-slate-400">
                                                        Harga Resmi:
                                                    </span>
                                                    <span className="font-mono text-base font-bold text-slate-900 tabular-nums">
                                                        {formatRupiah(
                                                            product.sellingPrice,
                                                        )}
                                                    </span>
                                                </div>

                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        sendWhatsAppOrder(
                                                            product,
                                                        )
                                                    }
                                                    className="flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-100"
                                                >
                                                    <MessageCircle className="h-3.5 w-3.5" />
                                                    <span>Tanya Stok</span>
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </section>

                    {/* Footer Info */}
                    <footer className="space-y-3 rounded-xl border border-slate-200 bg-white p-6 text-xs text-slate-600">
                        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                            <div>
                                <span className="block text-sm font-bold text-slate-900">
                                    {store.name}
                                </span>
                                <p className="mt-0.5 text-slate-500">
                                    {store.address}
                                </p>
                            </div>
                            <div className="text-slate-500">
                                Penanggung Jawab:{' '}
                                <strong>{store.owner_name}</strong> (
                                {store.phone})
                            </div>
                        </div>
                        <div className="flex flex-wrap justify-between gap-2 border-t border-slate-100 pt-3 text-[11px] text-slate-400">
                            <span>
                                Toko Sarana Pertanian, Obat Hama &amp; Pupuk
                                Berkualitas
                            </span>
                            <span>
                                Melayani Petani Cikajang &amp; Sekitarnya
                            </span>
                        </div>
                    </footer>
                </div>
            </main>
        </div>
    );
}
