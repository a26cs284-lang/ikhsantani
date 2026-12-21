import { Head, router, useForm, usePage } from '@inertiajs/react';
import {
    AlertCircle,
    Download,
    Edit3,
    Grid,
    List,
    MinusCircle,
    Package,
    Plus,
    PlusCircle,
    Printer,
    Search,
    Trash2,
    X,
} from 'lucide-react';
import type { FormEvent, KeyboardEvent } from 'react';
import { useMemo, useState } from 'react';
import { IdrCurrencyInput } from '@/components/idr-currency-input';
import InputError from '@/components/input-error';
import {
    GoldHairline,
    LuxuryPageHeader,
    ModalPortal,
    luxuryStyles,
} from '@/components/luxury-ui';
import {
    formatArrayText,
    formatIndonesianToday,
    formatRupiah,
    matchesArrayKeyword,
} from '@/lib/format';
import inventory from '@/routes/inventory';
import type { Product, ProductCategory } from '@/types';

type InventoryIndexProps = {
    products: Product[];
    categories: ProductCategory[];
    initialLowStockOnly: boolean;
};

type ProductFormState = {
    sku: string;
    name: string;
    category: ProductCategory;
    unit: string;
    cost_price: number | null;
    selling_price: number | null;
    stock: number | null;
    min_stock: number | null;
    active_ingredient: string;
    target_pests: string;
    product_info_source: string;
    is_cost_price_estimated: boolean;
};

const EMPTY_PRODUCT_FORM: ProductFormState = {
    sku: '',
    name: '',
    category: '',
    unit: '',
    cost_price: null,
    selling_price: null,
    stock: null,
    min_stock: null,
    active_ingredient: '',
    target_pests: '',
    product_info_source: '',
    is_cost_price_estimated: false,
};

function calculateMargin(
    sellingPrice: number,
    costPrice: number | null,
): { marginRp: number; marginPct: number } | null {
    if (costPrice === null) {
        return null;
    }

    const marginRp = sellingPrice - costPrice;
    const marginPct =
        costPrice > 0 ? Math.round((marginRp / costPrice) * 100) : 0;

    return { marginRp, marginPct };
}

export default function InventoryIndex({
    products,
    categories,
    initialLowStockOnly,
}: InventoryIndexProps) {
    const { store } = usePage().props;

    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCategory, setSelectedCategory] = useState<string>('Semua');
    const [showLowStockOnly, setShowLowStockOnly] =
        useState<boolean>(initialLowStockOnly);
    const [displayMode, setDisplayMode] = useState<'auto' | 'table' | 'cards'>(
        'auto',
    );

    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [editingProduct, setEditingProduct] = useState<Product | null>(null);
    const [adjustingProduct, setAdjustingProduct] = useState<{
        product: Product;
        delta: number;
        reason: string;
    } | null>(null);
    const [deletingProduct, setDeletingProduct] = useState<Product | null>(
        null,
    );
    const [isPrintPriceListOpen, setIsPrintPriceListOpen] = useState(false);

    const form = useForm<ProductFormState>(EMPTY_PRODUCT_FORM);

    const categoryTabs = useMemo(() => ['Semua', ...categories], [categories]);

    const stockSummary = useMemo(() => {
        let lowCount = 0;
        let outCount = 0;
        for (const p of products) {
            if (p.stock === 0) outCount++;
            if (p.stock <= p.minStock) lowCount++;
        }

        return {
            total: products.length,
            lowCount,
            outCount,
            healthyCount: Math.max(0, products.length - lowCount),
        };
    }, [products]);

    const openAddModal = () => {
        form.clearErrors();
        form.setData(EMPTY_PRODUCT_FORM);
        setEditingProduct(null);
        setIsAddModalOpen(true);
    };

    const handlePlainIntegerChange = (
        field: 'stock' | 'min_stock',
        rawValue: string,
    ) => {
        if (rawValue === '') {
            form.setData(field, null);
            return;
        }

        const parsed = Number.parseInt(rawValue, 10);
        if (Number.isFinite(parsed) && parsed >= 0) {
            form.setData(field, parsed);
        }
    };

    const preventNonIntegerKey = (e: KeyboardEvent<HTMLInputElement>) => {
        if (['e', 'E', '+', '-', '.', ','].includes(e.key)) {
            e.preventDefault();
        }
    };

    const openEditModal = (product: Product) => {
        form.clearErrors();
        form.setData({
            sku: product.sku,
            name: product.name,
            category: product.category,
            unit: product.unit,
            cost_price: product.costPrice,
            selling_price: product.sellingPrice,
            stock: product.stock,
            min_stock: product.minStock,
            active_ingredient: formatArrayText(product.activeIngredient),
            target_pests: formatArrayText(product.targetPests),
            product_info_source: product.productInfoSource ?? '',
            is_cost_price_estimated: product.isCostPriceEstimated,
        });
        setEditingProduct(product);
        setIsAddModalOpen(true);
    };

    const handleSaveProduct = (e: FormEvent) => {
        e.preventDefault();

        const options = {
            preserveScroll: true,
            onSuccess: () => {
                setIsAddModalOpen(false);
            },
        };

        if (editingProduct) {
            form.put(inventory.update.url(editingProduct.id), options);
        } else {
            form.post(inventory.store.url(), options);
        }
    };

    const handleConfirmStockAdjustment = () => {
        if (!adjustingProduct) return;

        router.patch(
            inventory.adjustStock.url(adjustingProduct.product.id),
            {
                delta: adjustingProduct.delta,
                reason: adjustingProduct.reason,
            },
            {
                preserveScroll: true,
                onSuccess: () => setAdjustingProduct(null),
            },
        );
    };

    const handleConfirmDelete = () => {
        if (!deletingProduct) return;

        router.delete(inventory.destroy.url(deletingProduct.id), {
            preserveScroll: true,
            onSuccess: () => setDeletingProduct(null),
        });
    };

    const filteredProducts = useMemo(() => {
        const keyword = searchQuery.trim().toLowerCase();

        return products.filter((product) => {
            const matchSearch =
                keyword === '' ||
                product.name.toLowerCase().includes(keyword) ||
                product.sku.toLowerCase().includes(keyword) ||
                matchesArrayKeyword(product.activeIngredient, keyword) ||
                matchesArrayKeyword(product.targetPests, keyword);

            const matchCategory =
                selectedCategory === 'Semua' ||
                product.category === selectedCategory;
            const matchLowStock =
                !showLowStockOnly || product.stock <= product.minStock;

            return matchSearch && matchCategory && matchLowStock;
        });
    }, [products, searchQuery, selectedCategory, showLowStockOnly]);

    return (
        <div>
            <Head title="Stok & Harga Resmi" />

            <div
                className={
                    isPrintPriceListOpen
                        ? 'no-print space-y-5 sm:space-y-6'
                        : 'space-y-5 sm:space-y-6'
                }
            >
                {/* Signature Luxury Page Header */}
                <LuxuryPageHeader
                    eyebrow="Manajemen Katalog & Harga"
                    title="Pencatatan Stok & Harga Resmi"
                    description="Mencegah kesalahan harga dan memantau stok sarana pertanian secara transparan di etalase toko."
                    actions={
                        <>
                            <button
                                type="button"
                                onClick={() => setIsPrintPriceListOpen(true)}
                                className={`${luxuryStyles.heroGhostBtn} min-h-[40px] touch-manipulation px-3.5 py-2 text-xs whitespace-nowrap`}
                                title="Cetak daftar harga resmi toko"
                            >
                                <Printer className="h-3.5 w-3.5 text-[#E5C98E]" />
                                <span className="hidden sm:inline">
                                    Cetak Daftar Harga
                                </span>
                                <span className="sm:hidden">Cetak</span>
                            </button>

                            <a
                                href={inventory.export.url()}
                                className={`${luxuryStyles.heroGhostBtn} min-h-[40px] touch-manipulation px-3.5 py-2 text-xs whitespace-nowrap`}
                                title="Unduh file CSV"
                            >
                                <Download className="h-3.5 w-3.5 text-[#E5C98E]" />
                                <span>Unduh CSV</span>
                            </a>

                            <button
                                type="button"
                                onClick={openAddModal}
                                className={`${luxuryStyles.goldBtn} min-h-[40px] touch-manipulation px-4 py-2 text-xs whitespace-nowrap`}
                            >
                                <Plus className="h-4 w-4" />
                                <span>Tambah Obat / Pupuk</span>
                            </button>
                        </>
                    }
                >
                    <div className="grid grid-cols-2 gap-2.5 text-xs sm:grid-cols-4">
                        <button
                            type="button"
                            onClick={() => {
                                setShowLowStockOnly(false);
                                setSelectedCategory('Semua');
                            }}
                            className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 py-2 text-left transition-colors hover:border-[#C8A96A]/40 hover:bg-white/[0.07]"
                        >
                            <span className="text-[#9BA9A2]">Total Item:</span>
                            <span className="font-mono font-bold text-[#FAF7F0] tabular-nums">
                                {stockSummary.total}
                            </span>
                        </button>

                        <div className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 py-2">
                            <span className="text-[#9BA9A2]">Stok Aman:</span>
                            <span className="font-mono font-bold text-emerald-300 tabular-nums">
                                {stockSummary.healthyCount}
                            </span>
                        </div>

                        <button
                            type="button"
                            onClick={() =>
                                setShowLowStockOnly(!showLowStockOnly)
                            }
                            className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left transition-colors ${
                                showLowStockOnly
                                    ? 'border-amber-400/50 bg-amber-400/15'
                                    : 'border-white/[0.08] bg-white/[0.04] hover:border-amber-400/40'
                            }`}
                        >
                            <span className="text-amber-200/90">
                                Perlu Restok:
                            </span>
                            <span className="font-mono font-bold text-amber-300 tabular-nums">
                                {stockSummary.lowCount}
                            </span>
                        </button>

                        <div className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 py-2">
                            <span className="text-rose-200/90">
                                Habis Total:
                            </span>
                            <span className="font-mono font-bold text-rose-300 tabular-nums">
                                {stockSummary.outCount}
                            </span>
                        </div>
                    </div>
                </LuxuryPageHeader>

                {/* Filter & Search Bar */}
                <div className={`${luxuryStyles.card} space-y-3 p-3.5 sm:p-4`}>
                    <GoldHairline />

                    <div className="flex flex-col justify-between gap-2.5 sm:flex-row sm:items-center">
                        <div className="relative flex-1">
                            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#737B75] dark:text-[#9BA9A2]" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Cari nama, SKU, bahan aktif (Mankozeb, Fipronil), atau sasaran hama..."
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

                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() =>
                                    setShowLowStockOnly(!showLowStockOnly)
                                }
                                className={`flex min-h-[42px] flex-1 touch-manipulation items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors sm:min-h-[40px] sm:flex-none ${
                                    showLowStockOnly
                                        ? 'border-amber-500/40 bg-amber-500/15 text-amber-800 dark:border-amber-400/40 dark:bg-amber-400/20 dark:text-amber-200'
                                        : 'border-[#DFD8CA] bg-white/90 text-[#4E5752] hover:border-[#C8A96A]/60 hover:text-[#111815] dark:border-white/12 dark:bg-white/[0.04] dark:text-[#9BA9A2] dark:hover:text-[#FAF7F0]'
                                }`}
                            >
                                <AlertCircle
                                    className={`h-3.5 w-3.5 ${
                                        showLowStockOnly
                                            ? 'text-amber-600 dark:text-amber-300'
                                            : 'text-[#737B75] dark:text-[#9BA9A2]'
                                    }`}
                                />
                                <span>Hanya Stok Menipis</span>
                            </button>

                            <div
                                className={`${luxuryStyles.pillGroup} hidden md:inline-flex`}
                            >
                                <button
                                    type="button"
                                    onClick={() => setDisplayMode('table')}
                                    className={`rounded-lg p-2 transition-colors ${
                                        displayMode === 'table' ||
                                        displayMode === 'auto'
                                            ? luxuryStyles.pillActive
                                            : luxuryStyles.pillInactive
                                    }`}
                                    title="Tampilan Tabel"
                                >
                                    <List className="h-4 w-4" />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setDisplayMode('cards')}
                                    className={`rounded-lg p-2 transition-colors ${
                                        displayMode === 'cards'
                                            ? luxuryStyles.pillActive
                                            : luxuryStyles.pillInactive
                                    }`}
                                    title="Tampilan Kartu"
                                >
                                    <Grid className="h-4 w-4" />
                                </button>
                            </div>
                        </div>
                    </div>

                    <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5 text-xs">
                        {categoryTabs.map((cat) => (
                            <button
                                key={cat}
                                type="button"
                                onClick={() => setSelectedCategory(cat)}
                                className={`min-h-[38px] touch-manipulation rounded-xl px-3.5 py-1.5 font-medium whitespace-nowrap transition-all sm:min-h-[34px] ${
                                    selectedCategory === cat
                                        ? 'bg-[#0B1B15] font-semibold text-[#FAF7F0] shadow-xs dark:border dark:border-[#C8A96A]/35 dark:bg-[#C8A96A]/20 dark:text-[#E8D2A0]'
                                        : 'border border-transparent bg-[#F5F1E8] text-[#4E5752] hover:border-[#C8A96A]/40 hover:text-[#111815] dark:bg-white/[0.04] dark:text-[#9BA9A2] dark:hover:text-[#FAF7F0]'
                                }`}
                            >
                                {cat}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Mobile & Card View */}
                <div
                    className={
                        displayMode === 'cards' ? 'block' : 'block md:hidden'
                    }
                >
                    <div
                        className={
                            displayMode === 'cards'
                                ? 'grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3'
                                : 'space-y-3'
                        }
                    >
                        {filteredProducts.length === 0 ? (
                            <div
                                className={`${luxuryStyles.card} col-span-full p-10 text-center`}
                            >
                                <Package className="mx-auto mb-2.5 h-10 w-10 text-[#C8A96A]/60" />
                                <p className="text-sm font-semibold text-[#111815] dark:text-[#FAF7F0]">
                                    Tidak ada produk yang cocok
                                </p>
                                <p className="mt-1 text-xs text-[#626A65] dark:text-[#9BA9A2]">
                                    Coba sesuaikan kata kunci atau filter
                                    kategori.
                                </p>
                            </div>
                        ) : (
                            filteredProducts.map((product) => {
                                const margin = calculateMargin(
                                    product.sellingPrice,
                                    product.costPrice,
                                );
                                const isLow = product.stock <= product.minStock;
                                const isOut = product.stock === 0;

                                return (
                                    <div
                                        key={product.id}
                                        className={`${luxuryStyles.card} space-y-3 p-4 hover:border-[#C8A96A]/55`}
                                    >
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="min-w-0">
                                                <h3 className="line-clamp-2 text-sm leading-snug font-bold text-[#111815] dark:text-[#FAF7F0]">
                                                    {product.name}
                                                </h3>
                                                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-[#626A65] dark:text-[#9BA9A2]">
                                                    <span className="rounded bg-[#EFEAE0] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#4E5752] dark:bg-white/10 dark:text-[#B6C2BC]">
                                                        {product.sku}
                                                    </span>
                                                    <span aria-hidden="true">
                                                        ·
                                                    </span>
                                                    <span>
                                                        {product.category}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        {product.activeIngredient.length >
                                            0 && (
                                            <div className="rounded-xl border border-emerald-700/15 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-medium text-[#0F3327] dark:border-emerald-400/20 dark:bg-emerald-400/10 dark:text-emerald-300">
                                                Bahan Aktif:{' '}
                                                {formatArrayText(
                                                    product.activeIngredient,
                                                    ' · ',
                                                )}
                                            </div>
                                        )}

                                        {product.targetPests.length > 0 && (
                                            <p className="text-[11px] leading-relaxed text-[#4E5752] dark:text-[#B6C2BC]">
                                                <span className="font-semibold text-[#111815] dark:text-[#FAF7F0]">
                                                    Sasaran:
                                                </span>{' '}
                                                {formatArrayText(
                                                    product.targetPests,
                                                )}
                                            </p>
                                        )}

                                        {product.productInfoSource && (
                                            <p className="text-[11px] text-[#737B75] dark:text-[#9BA9A2]">
                                                Sumber Info:{' '}
                                                {product.productInfoSource}
                                            </p>
                                        )}

                                        <div className="grid grid-cols-2 gap-2 border-t border-[#EFEAE0] pt-2.5 text-xs dark:border-white/10">
                                            <div>
                                                <span className="block text-[11px] text-[#737B75] dark:text-[#9BA9A2]">
                                                    Stok Fisik ({product.unit})
                                                </span>
                                                <div className="mt-1.5 flex items-center gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setAdjustingProduct(
                                                                {
                                                                    product,
                                                                    delta: -1,
                                                                    reason: 'Penyesuaian stok',
                                                                },
                                                            )
                                                        }
                                                        aria-label={`Kurangi stok ${product.name}`}
                                                        className="flex h-10 w-10 touch-manipulation items-center justify-center rounded-lg border border-[#E5DFD2] bg-[#F7F4EE] text-[#4E5752] transition-colors hover:border-rose-300 hover:text-rose-600 sm:h-8 sm:w-8 dark:border-white/10 dark:bg-white/[0.05] dark:text-[#B6C2BC]"
                                                    >
                                                        <MinusCircle className="h-4 w-4" />
                                                    </button>
                                                    <span
                                                        className={`rounded-lg px-2 py-0.5 font-mono text-sm font-bold ${
                                                            isOut
                                                                ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                                                                : isLow
                                                                  ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                                                                  : 'text-[#111815] dark:text-[#FAF7F0]'
                                                        }`}
                                                    >
                                                        {product.stock}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setAdjustingProduct(
                                                                {
                                                                    product,
                                                                    delta: 1,
                                                                    reason: 'Barang masuk',
                                                                },
                                                            )
                                                        }
                                                        aria-label={`Tambah stok ${product.name}`}
                                                        className="flex h-10 w-10 touch-manipulation items-center justify-center rounded-lg border border-[#E5DFD2] bg-[#F7F4EE] text-[#4E5752] transition-colors hover:border-emerald-400 hover:text-emerald-700 sm:h-8 sm:w-8 dark:border-white/10 dark:bg-white/[0.05] dark:text-[#B6C2BC] dark:hover:text-emerald-300"
                                                    >
                                                        <PlusCircle className="h-4 w-4" />
                                                    </button>
                                                </div>
                                            </div>

                                            <div className="text-right">
                                                <span className="block text-[11px] text-[#737B75] dark:text-[#9BA9A2]">
                                                    Harga Jual Resmi
                                                </span>
                                                <div className="mt-0.5 font-mono text-base font-bold text-[#111815] tabular-nums dark:text-[#FAF7F0]">
                                                    {formatRupiah(
                                                        product.sellingPrice,
                                                    )}
                                                </div>
                                                <div className="font-mono text-[10px] text-emerald-700 dark:text-emerald-300">
                                                    Modal:{' '}
                                                    {product.costPrice !==
                                                        null && margin !== null
                                                        ? `${formatRupiah(product.costPrice)} (+${margin.marginPct}%)${product.isCostPriceEstimated ? ' · Est' : ''}`
                                                        : 'Belum diisi'}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex items-center justify-between border-t border-[#EFEAE0] pt-2.5 text-xs dark:border-white/10">
                                            <span className="text-[11px] text-[#737B75] dark:text-[#9BA9A2]">
                                                Batas min:{' '}
                                                <strong className="font-mono text-[#111815] dark:text-[#FAF7F0]">
                                                    {product.minStock}
                                                </strong>
                                            </span>
                                            <div className="flex items-center gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        openEditModal(product)
                                                    }
                                                    className={`${luxuryStyles.secondaryBtn} min-h-[38px] touch-manipulation px-3 py-1.5 text-xs sm:min-h-0 sm:px-2.5`}
                                                >
                                                    <Edit3 className="h-3.5 w-3.5 text-[#7A6234] dark:text-[#E5C98E]" />
                                                    <span>Edit</span>
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setDeletingProduct(
                                                            product,
                                                        )
                                                    }
                                                    aria-label={`Hapus ${product.name}`}
                                                    className="flex h-9 w-9 touch-manipulation items-center justify-center rounded-lg text-rose-600 transition-colors hover:bg-rose-500/10 sm:h-8 sm:w-8 dark:text-rose-400"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>

                {/* Desktop & Tablet Table View */}
                <div
                    className={`${luxuryStyles.card} ${
                        displayMode === 'cards' ? 'hidden' : 'hidden md:block'
                    }`}
                >
                    <GoldHairline />

                    <div className="overflow-x-auto">
                        <table className="w-full border-collapse text-left text-sm">
                            <thead>
                                <tr className={luxuryStyles.tableHeaderRow}>
                                    <th className="px-4 py-3.5">
                                        Nama Produk &amp; SKU
                                    </th>
                                    <th className="px-4 py-3.5">Kategori</th>
                                    <th className="px-4 py-3.5">Kemasan</th>
                                    <th className="px-4 py-3.5 text-center">
                                        Stok Fisik
                                    </th>
                                    <th className="px-4 py-3.5 text-right">
                                        Harga Modal
                                    </th>
                                    <th className="px-4 py-3.5 text-right">
                                        Harga Jual Resmi
                                    </th>
                                    <th className="px-4 py-3.5 text-right">
                                        Margin
                                    </th>
                                    <th className="px-4 py-3.5 text-center">
                                        Aksi
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#EFEAE0] dark:divide-white/[0.07]">
                                {filteredProducts.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={8}
                                            className="py-12 text-center"
                                        >
                                            <Package className="mx-auto mb-2 h-10 w-10 text-[#C8A96A]/60" />
                                            <p className="text-sm font-semibold text-[#111815] dark:text-[#FAF7F0]">
                                                Tidak ada produk yang cocok
                                                dengan pencarian
                                            </p>
                                            <p className="mt-1 text-xs text-[#626A65] dark:text-[#9BA9A2]">
                                                Coba sesuaikan kata kunci
                                                pencarian atau ubah filter
                                                kategori.
                                            </p>
                                        </td>
                                    </tr>
                                ) : (
                                    filteredProducts.map((product) => {
                                        const margin = calculateMargin(
                                            product.sellingPrice,
                                            product.costPrice,
                                        );
                                        const isLow =
                                            product.stock <= product.minStock;
                                        const isOut = product.stock === 0;

                                        return (
                                            <tr
                                                key={product.id}
                                                className="transition-colors hover:bg-[#FAF7F1] dark:hover:bg-white/[0.03]"
                                            >
                                                <td className="px-4 py-3.5">
                                                    <div className="font-semibold text-[#111815] dark:text-[#FAF7F0]">
                                                        {product.name}
                                                    </div>
                                                    <div className="mt-0.5 font-mono text-xs text-[#737B75] dark:text-[#9BA9A2]">
                                                        {product.sku}
                                                    </div>
                                                    {product.activeIngredient
                                                        .length > 0 && (
                                                        <div className="mt-1 text-[11px] font-medium text-[#0F3327] dark:text-emerald-300">
                                                            Bahan Aktif:{' '}
                                                            {formatArrayText(
                                                                product.activeIngredient,
                                                                ' · ',
                                                            )}
                                                        </div>
                                                    )}
                                                    {product.targetPests
                                                        .length > 0 && (
                                                        <div
                                                            className="mt-0.5 max-w-xs truncate text-[11px] text-[#626A65] dark:text-[#9BA9A2]"
                                                            title={formatArrayText(
                                                                product.targetPests,
                                                            )}
                                                        >
                                                            Sasaran:{' '}
                                                            {formatArrayText(
                                                                product.targetPests,
                                                            )}
                                                        </div>
                                                    )}
                                                    {product.productInfoSource && (
                                                        <div
                                                            className="mt-0.5 max-w-xs truncate text-[11px] text-[#878E89]"
                                                            title={
                                                                product.productInfoSource
                                                            }
                                                        >
                                                            Sumber:{' '}
                                                            {
                                                                product.productInfoSource
                                                            }
                                                        </div>
                                                    )}
                                                </td>

                                                <td className="px-4 py-3.5 whitespace-nowrap">
                                                    <span className="inline-flex rounded-lg border border-[#E5DFD2] bg-[#FAF7F1] px-2.5 py-1 text-xs font-medium text-[#2A322E] dark:border-white/10 dark:bg-white/[0.05] dark:text-[#DFDBD0]">
                                                        {product.category}
                                                    </span>
                                                </td>

                                                <td className="px-4 py-3.5 text-xs whitespace-nowrap text-[#626A65] dark:text-[#B6C2BC]">
                                                    {product.unit}
                                                </td>

                                                <td className="px-4 py-3.5 whitespace-nowrap">
                                                    <div className="flex items-center justify-center gap-1.5">
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                setAdjustingProduct(
                                                                    {
                                                                        product,
                                                                        delta: -1,
                                                                        reason: 'Penyesuaian stok',
                                                                    },
                                                                )
                                                            }
                                                            className="rounded-md p-1 text-[#737B75] transition-colors hover:bg-rose-500/10 hover:text-rose-600 dark:text-[#9BA9A2] dark:hover:text-rose-300"
                                                            title="Kurang 1 unit"
                                                        >
                                                            <MinusCircle className="h-4 w-4" />
                                                        </button>

                                                        <div className="min-w-[52px] text-center">
                                                            <span
                                                                className={`inline-block rounded-md px-2 py-0.5 font-mono text-sm font-bold ${
                                                                    isOut
                                                                        ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                                                                        : isLow
                                                                          ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                                                                          : 'font-semibold text-[#111815] dark:text-[#FAF7F0]'
                                                                }`}
                                                            >
                                                                {product.stock}
                                                            </span>
                                                            <div className="font-mono text-[10px] text-[#737B75] dark:text-[#9BA9A2]">
                                                                min{' '}
                                                                {
                                                                    product.minStock
                                                                }
                                                            </div>
                                                        </div>

                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                setAdjustingProduct(
                                                                    {
                                                                        product,
                                                                        delta: 1,
                                                                        reason: 'Barang masuk / kulakan',
                                                                    },
                                                                )
                                                            }
                                                            className="rounded-md p-1 text-[#737B75] transition-colors hover:bg-emerald-500/10 hover:text-emerald-700 dark:text-[#9BA9A2] dark:hover:text-emerald-300"
                                                            title="Tambah 1 unit"
                                                        >
                                                            <PlusCircle className="h-4 w-4" />
                                                        </button>
                                                    </div>
                                                </td>

                                                <td className="px-4 py-3.5 text-right font-mono text-xs whitespace-nowrap text-[#626A65] tabular-nums dark:text-[#B6C2BC]">
                                                    {product.costPrice !==
                                                    null ? (
                                                        <div>
                                                            <span>
                                                                {formatRupiah(
                                                                    product.costPrice,
                                                                )}
                                                            </span>
                                                            {product.isCostPriceEstimated && (
                                                                <span className="block font-sans text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                                                                    Estimasi
                                                                </span>
                                                            )}
                                                        </div>
                                                    ) : (
                                                        <span className="text-[#969D98]">
                                                            -
                                                        </span>
                                                    )}
                                                </td>

                                                <td className="px-4 py-3.5 text-right font-mono text-sm font-bold whitespace-nowrap text-[#111815] tabular-nums dark:text-[#FAF7F0]">
                                                    {formatRupiah(
                                                        product.sellingPrice,
                                                    )}
                                                </td>

                                                <td className="px-4 py-3.5 text-right font-mono text-xs whitespace-nowrap tabular-nums">
                                                    {margin !== null ? (
                                                        <>
                                                            <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                                                                +
                                                                {formatRupiah(
                                                                    margin.marginRp,
                                                                )}
                                                            </span>
                                                            <div className="text-[10px] text-[#737B75] dark:text-[#9BA9A2]">
                                                                (
                                                                {
                                                                    margin.marginPct
                                                                }
                                                                %)
                                                            </div>
                                                        </>
                                                    ) : (
                                                        <span className="text-[#969D98]">
                                                            -
                                                        </span>
                                                    )}
                                                </td>

                                                <td className="px-4 py-3.5 text-center whitespace-nowrap">
                                                    <div className="flex items-center justify-center gap-1">
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                openEditModal(
                                                                    product,
                                                                )
                                                            }
                                                            className="rounded-lg p-1.5 text-[#626A65] transition-colors hover:bg-[#F2EDE2] hover:text-[#0F3327] dark:text-[#9BA9A2] dark:hover:bg-white/10 dark:hover:text-[#E5C98E]"
                                                            title="Ubah Data"
                                                        >
                                                            <Edit3 className="h-4 w-4" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                setDeletingProduct(
                                                                    product,
                                                                )
                                                            }
                                                            className="rounded-lg p-1.5 text-[#626A65] transition-colors hover:bg-rose-500/10 hover:text-rose-600 dark:text-[#9BA9A2] dark:hover:text-rose-400"
                                                            title="Hapus"
                                                        >
                                                            <Trash2 className="h-4 w-4" />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EFEAE0] bg-[#FAF7F1]/80 px-4 py-3 text-xs text-[#626A65] dark:border-white/10 dark:bg-white/[0.025] dark:text-[#9BA9A2]">
                        <div>
                            Menampilkan{' '}
                            <strong className="text-[#111815] dark:text-[#FAF7F0]">
                                {filteredProducts.length}
                            </strong>{' '}
                            dari{' '}
                            <strong className="text-[#111815] dark:text-[#FAF7F0]">
                                {products.length}
                            </strong>{' '}
                            produk sarana pertanian
                        </div>
                        <div className="text-[11px] text-[#7A6234] dark:text-[#E5C98E]/80">
                            *Harga jual resmi IkhsanTani Cikajang (Terkonfirmasi
                            dengan Pak Usman)
                        </div>
                    </div>
                </div>
            </div>

            {/* Add / Edit Product Modal */}
            {isAddModalOpen && (
                <ModalPortal>
                    <div className={`no-print ${luxuryStyles.modalBackdrop}`}>
                        <div
                            className={`${luxuryStyles.modalCard} flex max-h-[calc(100dvh-1.5rem)] w-full max-w-xl animate-in flex-col duration-150 zoom-in-95 fade-in sm:max-h-[92dvh]`}
                        >
                            <GoldHairline />

                            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#EFEAE0] px-4 py-3.5 sm:px-5 sm:py-4 dark:border-white/10">
                                <div className="min-w-0">
                                    <h3 className="text-base font-bold text-[#111815] dark:text-[#FAF7F0]">
                                        {editingProduct
                                            ? 'Ubah Data Obat / Pupuk'
                                            : 'Tambah Obat / Pupuk Baru'}
                                    </h3>
                                    <p className="text-xs text-[#626A65] dark:text-[#9BA9A2]">
                                        Data resmi toko sarana pertanian
                                        IkhsanTani Cikajang
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setIsAddModalOpen(false)}
                                    aria-label="Tutup modal produk"
                                    className="flex h-9 w-9 shrink-0 touch-manipulation items-center justify-center rounded-lg text-[#737B75] hover:bg-black/5 hover:text-[#111815] dark:text-[#9BA9A2] dark:hover:bg-white/10 dark:hover:text-white"
                                >
                                    <X className="h-5 w-5" />
                                </button>
                            </div>

                            <form
                                id="inventory-product-form"
                                onSubmit={handleSaveProduct}
                                className="min-h-0 flex-1 space-y-3.5 overflow-y-auto overscroll-contain p-4 text-xs sm:p-5"
                            >
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    <div>
                                        <label className="mb-1 block font-medium text-[#2A322E] dark:text-[#DFDBD0]">
                                            Kode SKU / Barcode
                                        </label>
                                        <input
                                            type="text"
                                            required
                                            placeholder="Contoh: PRD-0001"
                                            value={form.data.sku}
                                            onChange={(e) =>
                                                form.setData(
                                                    'sku',
                                                    e.target.value,
                                                )
                                            }
                                            className={`${luxuryStyles.input} min-h-[42px] px-3 py-2 font-mono text-base sm:min-h-[38px] sm:text-xs`}
                                        />
                                        <InputError
                                            className="mt-1"
                                            message={form.errors.sku}
                                        />
                                    </div>

                                    <div>
                                        <label className="mb-1 block font-medium text-[#2A322E] dark:text-[#DFDBD0]">
                                            Kategori
                                        </label>
                                        <input
                                            type="text"
                                            required
                                            list="product-category-presets"
                                            placeholder="Pilih atau ketik kategori..."
                                            value={form.data.category}
                                            onChange={(e) =>
                                                form.setData(
                                                    'category',
                                                    e.target.value,
                                                )
                                            }
                                            className={`${luxuryStyles.input} min-h-[42px] px-3 py-2 text-base sm:min-h-[38px] sm:text-xs`}
                                        />
                                        <datalist id="product-category-presets">
                                            {categories.map((cat) => (
                                                <option key={cat} value={cat} />
                                            ))}
                                        </datalist>
                                        <div className="no-scrollbar mt-1.5 flex items-center gap-1 overflow-x-auto pb-0.5 sm:hidden">
                                            {categories.map((cat) => (
                                                <button
                                                    key={cat}
                                                    type="button"
                                                    onClick={() =>
                                                        form.setData(
                                                            'category',
                                                            cat,
                                                        )
                                                    }
                                                    className={`shrink-0 rounded-lg px-2 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                                                        form.data.category ===
                                                        cat
                                                            ? 'bg-[#0B1B15] text-[#FAF7F0] dark:bg-[#C8A96A]/25 dark:text-[#E8D2A0]'
                                                            : 'bg-[#F5F1E8] text-[#4E5752] dark:bg-white/[0.06] dark:text-[#9BA9A2]'
                                                    }`}
                                                >
                                                    {cat}
                                                </button>
                                            ))}
                                        </div>
                                        <InputError
                                            className="mt-1"
                                            message={form.errors.category}
                                        />
                                    </div>

                                    <div className="sm:col-span-2">
                                        <label className="mb-1 block font-medium text-[#2A322E] dark:text-[#DFDBD0]">
                                            Nama Produk Dagang
                                        </label>
                                        <input
                                            type="text"
                                            required
                                            placeholder="Contoh: Antracol 70 WP / NPK Mutiara 16-16-16"
                                            value={form.data.name}
                                            onChange={(e) =>
                                                form.setData(
                                                    'name',
                                                    e.target.value,
                                                )
                                            }
                                            className={`${luxuryStyles.input} min-h-[42px] px-3 py-2 text-base font-semibold sm:min-h-[38px] sm:text-sm`}
                                        />
                                        <InputError
                                            className="mt-1"
                                            message={form.errors.name}
                                        />
                                    </div>

                                    <div>
                                        <label className="mb-1 block font-medium text-[#2A322E] dark:text-[#DFDBD0]">
                                            Bahan Aktif
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="Contoh: Simoksanil 29%; Famoksadon 22,5%"
                                            value={form.data.active_ingredient}
                                            onChange={(e) =>
                                                form.setData(
                                                    'active_ingredient',
                                                    e.target.value,
                                                )
                                            }
                                            className={`${luxuryStyles.input} min-h-[42px] px-3 py-2 text-base sm:min-h-[38px] sm:text-xs`}
                                        />
                                        <InputError
                                            className="mt-1"
                                            message={
                                                form.errors.active_ingredient
                                            }
                                        />
                                    </div>

                                    <div>
                                        <label className="mb-1 block font-medium text-[#2A322E] dark:text-[#DFDBD0]">
                                            Satuan Kemasan
                                        </label>
                                        <input
                                            type="text"
                                            required
                                            placeholder="Contoh: Bungkus 500 gr / Botol 250 ml / Zak 50 kg"
                                            value={form.data.unit}
                                            onChange={(e) =>
                                                form.setData(
                                                    'unit',
                                                    e.target.value,
                                                )
                                            }
                                            className={`${luxuryStyles.input} min-h-[42px] px-3 py-2 text-base sm:min-h-[38px] sm:text-xs`}
                                        />
                                        <InputError
                                            className="mt-1"
                                            message={form.errors.unit}
                                        />
                                    </div>

                                    <div>
                                        <label className="mb-1 block font-medium text-[#2A322E] dark:text-[#DFDBD0]">
                                            Harga Modal / Kulakan (IDR,
                                            opsional)
                                        </label>
                                        <IdrCurrencyInput
                                            placeholder="Opsional, contoh: 85.000"
                                            value={form.data.cost_price}
                                            onChange={(val) =>
                                                form.setData('cost_price', val)
                                            }
                                            className="min-h-[42px] py-2 font-mono text-base sm:min-h-[38px] sm:text-xs"
                                        />
                                        <InputError
                                            className="mt-1"
                                            message={form.errors.cost_price}
                                        />
                                    </div>

                                    <div>
                                        <label className="mb-1 block font-medium text-[#2A322E] dark:text-[#DFDBD0]">
                                            Harga Jual Resmi Toko (IDR)
                                        </label>
                                        <IdrCurrencyInput
                                            required
                                            placeholder="Contoh: 100.000"
                                            value={form.data.selling_price}
                                            onChange={(val) =>
                                                form.setData(
                                                    'selling_price',
                                                    val,
                                                )
                                            }
                                            className="min-h-[42px] py-2 font-mono text-base font-bold text-[#0F3327] sm:min-h-[38px] sm:text-xs dark:text-[#E5C98E]"
                                        />
                                        {form.data.cost_price !== null &&
                                            form.data.selling_price !== null &&
                                            form.data.selling_price <
                                                form.data.cost_price && (
                                                <p className="mt-1 text-[11px] font-medium text-rose-600 dark:text-rose-400">
                                                    Peringatan: Harga jual di
                                                    bawah harga modal (potensi
                                                    rugi)!
                                                </p>
                                            )}
                                        <InputError
                                            className="mt-1"
                                            message={form.errors.selling_price}
                                        />
                                    </div>

                                    <div>
                                        <label className="mb-1 block font-medium text-[#2A322E] dark:text-[#DFDBD0]">
                                            Stok Fisik Saat Ini
                                        </label>
                                        <input
                                            type="number"
                                            inputMode="numeric"
                                            min="0"
                                            step={1}
                                            required
                                            placeholder="Contoh: 10"
                                            value={form.data.stock ?? ''}
                                            onKeyDown={preventNonIntegerKey}
                                            onChange={(e) =>
                                                handlePlainIntegerChange(
                                                    'stock',
                                                    e.target.value,
                                                )
                                            }
                                            className={`${luxuryStyles.input} min-h-[42px] px-3 py-2 font-mono text-base sm:min-h-[38px] sm:text-xs`}
                                        />
                                        <InputError
                                            className="mt-1"
                                            message={form.errors.stock}
                                        />
                                    </div>

                                    <div>
                                        <label className="mb-1 block font-medium text-[#2A322E] dark:text-[#DFDBD0]">
                                            Batas Minimal Stok (Peringatan)
                                        </label>
                                        <input
                                            type="number"
                                            inputMode="numeric"
                                            min="0"
                                            step={1}
                                            required
                                            placeholder="Contoh: 5"
                                            value={form.data.min_stock ?? ''}
                                            onKeyDown={preventNonIntegerKey}
                                            onChange={(e) =>
                                                handlePlainIntegerChange(
                                                    'min_stock',
                                                    e.target.value,
                                                )
                                            }
                                            className={`${luxuryStyles.input} min-h-[42px] px-3 py-2 font-mono text-base sm:min-h-[38px] sm:text-xs`}
                                        />
                                        <InputError
                                            className="mt-1"
                                            message={form.errors.min_stock}
                                        />
                                    </div>

                                    <div className="sm:col-span-2">
                                        <label className="mb-1 block font-medium text-[#2A322E] dark:text-[#DFDBD0]">
                                            Hama / Penyakit Sasaran Petani
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="Contoh: Ulat grayak; Busuk buah cabai (pisahkan dengan ; )"
                                            value={form.data.target_pests}
                                            onChange={(e) =>
                                                form.setData(
                                                    'target_pests',
                                                    e.target.value,
                                                )
                                            }
                                            className={`${luxuryStyles.input} min-h-[42px] px-3 py-2 text-base sm:min-h-[38px] sm:text-xs`}
                                        />
                                        <InputError
                                            className="mt-1"
                                            message={form.errors.target_pests}
                                        />
                                    </div>

                                    <div className="sm:col-span-2">
                                        <label className="mb-1 block font-medium text-[#2A322E] dark:text-[#DFDBD0]">
                                            Sumber Informasi Produk (opsional)
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="Contoh: Label Kemasan Resmi Bayer / Portal Kementan"
                                            value={
                                                form.data.product_info_source
                                            }
                                            onChange={(e) =>
                                                form.setData(
                                                    'product_info_source',
                                                    e.target.value,
                                                )
                                            }
                                            className={`${luxuryStyles.input} min-h-[42px] px-3 py-2 text-base sm:min-h-[38px] sm:text-xs`}
                                        />
                                        <InputError
                                            className="mt-1"
                                            message={
                                                form.errors.product_info_source
                                            }
                                        />
                                    </div>

                                    <div
                                        className={`${luxuryStyles.subCard} flex flex-wrap gap-4 px-3 py-2 sm:col-span-2`}
                                    >
                                        <label className="flex min-h-[40px] w-full cursor-pointer items-center gap-2.5 text-[#2A322E] dark:text-[#DFDBD0]">
                                            <input
                                                type="checkbox"
                                                checked={
                                                    form.data
                                                        .is_cost_price_estimated
                                                }
                                                onChange={(e) =>
                                                    form.setData(
                                                        'is_cost_price_estimated',
                                                        e.target.checked,
                                                    )
                                                }
                                                className="h-5 w-5 rounded border-[#C7BFB0] text-[#0F3327]"
                                            />
                                            <span>
                                                Harga modal masih estimasi
                                            </span>
                                        </label>
                                    </div>
                                </div>
                            </form>

                            <div className="flex shrink-0 items-center justify-end gap-2 border-t border-[#EFEAE0] bg-[#FAF7F1]/85 px-4 py-3 sm:px-5 sm:py-3.5 dark:border-white/10 dark:bg-white/[0.03]">
                                <button
                                    type="button"
                                    onClick={() => setIsAddModalOpen(false)}
                                    className={`${luxuryStyles.secondaryBtn} min-h-[42px] shrink-0 px-4 py-2 text-xs sm:min-h-[38px]`}
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    form="inventory-product-form"
                                    disabled={form.processing}
                                    className={`${luxuryStyles.primaryBtn} min-h-[42px] flex-1 px-4 py-2 text-xs whitespace-nowrap sm:min-h-[38px] sm:flex-none sm:px-5`}
                                >
                                    {form.processing
                                        ? 'Menyimpan...'
                                        : editingProduct
                                          ? 'Simpan Perubahan'
                                          : 'Tambah Produk'}
                                </button>
                            </div>
                        </div>
                    </div>
                </ModalPortal>
            )}

            {/* Stock Adjustment Confirmation Modal */}
            {adjustingProduct && (
                <ModalPortal>
                    <div className={`no-print ${luxuryStyles.modalBackdrop}`}>
                        <div
                            className={`${luxuryStyles.modalCard} flex max-h-[calc(100dvh-1.5rem)] w-full max-w-sm flex-col space-y-4 overflow-y-auto overscroll-contain p-4 text-xs sm:max-h-[90dvh] sm:p-5`}
                        >
                            <GoldHairline />

                            <h3 className="text-sm font-bold text-[#111815] dark:text-[#FAF7F0]">
                                Sesuaikan Stok: {adjustingProduct.product.name}
                            </h3>

                            <p className="text-[#626A65] dark:text-[#9BA9A2]">
                                Apakah Anda ingin mengubah jumlah stok fisik
                                barang ini?
                            </p>

                            <div
                                className={`${luxuryStyles.subCard} flex items-center justify-center gap-3 py-3.5 font-mono text-base`}
                            >
                                <span>
                                    Stok Awal:{' '}
                                    <strong>
                                        {adjustingProduct.product.stock}
                                    </strong>
                                </span>
                                <span className="text-[#C8A96A]">→</span>
                                <span className="font-bold text-emerald-700 dark:text-emerald-300">
                                    {Math.max(
                                        0,
                                        adjustingProduct.product.stock +
                                            adjustingProduct.delta,
                                    )}
                                </span>
                            </div>

                            <div className="flex items-center justify-end gap-2 pt-1">
                                <button
                                    type="button"
                                    onClick={() => setAdjustingProduct(null)}
                                    className={`${luxuryStyles.secondaryBtn} min-h-[40px] shrink-0 px-4 py-2 sm:min-h-[38px]`}
                                >
                                    Batal
                                </button>
                                <button
                                    type="button"
                                    onClick={handleConfirmStockAdjustment}
                                    className={`${luxuryStyles.primaryBtn} min-h-[40px] flex-1 px-4 py-2 whitespace-nowrap sm:min-h-[38px] sm:flex-none`}
                                >
                                    Simpan Penyesuaian
                                </button>
                            </div>
                        </div>
                    </div>
                </ModalPortal>
            )}

            {/* Delete Confirmation Modal */}
            {deletingProduct && (
                <ModalPortal>
                    <div className={`no-print ${luxuryStyles.modalBackdrop}`}>
                        <div
                            className={`${luxuryStyles.modalCard} flex max-h-[calc(100dvh-1.5rem)] w-full max-w-sm flex-col space-y-4 overflow-y-auto overscroll-contain p-4 text-xs sm:max-h-[90dvh] sm:p-5`}
                        >
                            <GoldHairline />

                            <h3 className="text-sm font-bold text-[#111815] dark:text-[#FAF7F0]">
                                Hapus Produk dari Inventaris?
                            </h3>
                            <p className="leading-relaxed text-[#626A65] dark:text-[#9BA9A2]">
                                Apakah Anda yakin ingin menghapus produk{' '}
                                <strong className="text-[#111815] dark:text-[#FAF7F0]">
                                    {deletingProduct.name}
                                </strong>{' '}
                                (
                                <span className="font-mono">
                                    {deletingProduct.sku}
                                </span>
                                )? Riwayat transaksi lama tetap aman tersimpan.
                            </p>
                            <div className="flex items-center justify-end gap-2 pt-1">
                                <button
                                    type="button"
                                    onClick={() => setDeletingProduct(null)}
                                    className={`${luxuryStyles.secondaryBtn} min-h-[40px] shrink-0 px-4 py-2 sm:min-h-[38px]`}
                                >
                                    Batal
                                </button>
                                <button
                                    type="button"
                                    onClick={handleConfirmDelete}
                                    className="min-h-[40px] flex-1 rounded-xl bg-rose-600 px-4 py-2 font-semibold whitespace-nowrap text-white shadow-xs transition-colors hover:bg-rose-700 sm:min-h-[38px] sm:flex-none"
                                >
                                    Hapus Produk
                                </button>
                            </div>
                        </div>
                    </div>
                </ModalPortal>
            )}

            {/* Printable Official Price List Modal */}
            {isPrintPriceListOpen && (
                <ModalPortal>
                    <div
                        className={`print-modal-backdrop ${luxuryStyles.modalBackdrop}`}
                    >
                        <div className="print-modal-card relative my-auto flex max-h-[calc(100dvh-1.5rem)] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#C8A96A]/30 bg-white text-slate-900 shadow-2xl sm:max-h-[92dvh]">
                            <div className="no-print flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[#C8A96A]/25 bg-[#0B1B15] px-4 py-3.5 text-[#FAF7F0] sm:px-5">
                                <div className="min-w-0 flex-1">
                                    <h3 className="text-sm font-bold sm:text-base">
                                        Daftar Harga Resmi {store.name}
                                    </h3>
                                    <p className="text-[11px] text-[#B6C2BC]">
                                        Siap cetak untuk dipajang di etalase
                                        toko di Cikajang Garut
                                    </p>
                                </div>
                                <div className="flex shrink-0 items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => window.print()}
                                        className={`${luxuryStyles.goldBtn} min-h-[38px] px-3.5 py-2 text-xs`}
                                    >
                                        <Printer className="h-4 w-4" />
                                        <span>Cetak</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setIsPrintPriceListOpen(false)
                                        }
                                        aria-label="Tutup daftar harga"
                                        className="flex h-9 w-9 touch-manipulation items-center justify-center rounded-lg text-[#B6C2BC] hover:bg-white/10 hover:text-white"
                                    >
                                        <X className="h-5 w-5" />
                                    </button>
                                </div>
                            </div>

                            <div className="scrollbar-paper min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain bg-white p-4 font-sans text-xs text-slate-900 sm:p-6">
                                <div className="border-b-2 border-slate-900 pb-3 text-center">
                                    <h2 className="text-lg font-bold tracking-wider text-slate-900 uppercase sm:text-xl">
                                        {store.name}
                                    </h2>
                                    <p className="text-xs font-medium text-slate-600">
                                        {store.address} · Telp: {store.phone}
                                    </p>
                                    <p className="mt-0.5 text-[11px] text-slate-500 italic">
                                        Daftar Harga Resmi Obat Hama Tanaman,
                                        Jamur &amp; Pupuk (Update:{' '}
                                        {formatIndonesianToday()})
                                    </p>
                                </div>

                                <div className="overflow-x-auto">
                                    <table className="w-full border border-slate-300 text-left text-xs">
                                        <thead>
                                            <tr className="border-b border-slate-300 bg-slate-100">
                                                <th className="border-r border-slate-300 px-3 py-2">
                                                    No
                                                </th>
                                                <th className="border-r border-slate-300 px-3 py-2">
                                                    Nama Produk
                                                </th>
                                                <th className="border-r border-slate-300 px-3 py-2">
                                                    Kategori
                                                </th>
                                                <th className="border-r border-slate-300 px-3 py-2">
                                                    Kemasan
                                                </th>
                                                <th className="px-3 py-2 text-right">
                                                    Harga Jual Resmi
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-200">
                                            {products.map((product, idx) => (
                                                <tr key={product.id}>
                                                    <td className="border-r border-slate-200 px-3 py-1.5 text-center font-mono">
                                                        {idx + 1}
                                                    </td>
                                                    <td className="border-r border-slate-200 px-3 py-1.5 font-medium text-slate-900">
                                                        {product.name}
                                                    </td>
                                                    <td className="border-r border-slate-200 px-3 py-1.5 text-slate-600">
                                                        {product.category}
                                                    </td>
                                                    <td className="border-r border-slate-200 px-3 py-1.5 text-slate-600">
                                                        {product.unit}
                                                    </td>
                                                    <td className="px-3 py-1.5 text-right font-mono font-bold text-slate-900">
                                                        {formatRupiah(
                                                            product.sellingPrice,
                                                        )}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 text-[11px] text-slate-500">
                                    <span>
                                        *Harga resmi transparan untuk para
                                        petani.
                                    </span>
                                    <span>
                                        Penanggung Jawab: {store.owner_name}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </ModalPortal>
            )}
        </div>
    );
}
