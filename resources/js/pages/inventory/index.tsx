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
import type { FormEvent } from 'react';
import { useMemo, useState } from 'react';
import InputError from '@/components/input-error';
import { formatIndonesianToday, formatRupiah } from '@/lib/format';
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
    selling_price: number;
    stock: number;
    min_stock: number;
    active_ingredient: string;
    target_pests: string;
    product_info_source: string;
    is_cost_price_estimated: boolean;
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

    const form = useForm<ProductFormState>({
        sku: '',
        name: '',
        category: categories[0] ?? 'Fungisida',
        unit: 'Bungkus 500 gr',
        cost_price: 30000,
        selling_price: 35000,
        stock: 10,
        min_stock: 5,
        active_ingredient: '',
        target_pests: '',
        product_info_source: '',
        is_cost_price_estimated: false,
    });

    const categoryTabs = useMemo(() => ['Semua', ...categories], [categories]);

    const openAddModal = () => {
        form.clearErrors();
        form.setData({
            sku: `PRD-${Date.now().toString().slice(-4)}`,
            name: '',
            category: categories[0] ?? 'Fungisida',
            unit: 'Bungkus 500 gr',
            cost_price: null,
            selling_price: 35000,
            stock: 10,
            min_stock: 5,
            active_ingredient: '',
            target_pests: '',
            product_info_source: '',
            is_cost_price_estimated: false,
        });
        setEditingProduct(null);
        setIsAddModalOpen(true);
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
            active_ingredient: product.activeIngredient ?? '',
            target_pests: product.targetPests ?? '',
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
                (product.activeIngredient ?? '')
                    .toLowerCase()
                    .includes(keyword) ||
                (product.targetPests ?? '').toLowerCase().includes(keyword);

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
                        ? 'no-print space-y-4 sm:space-y-6'
                        : 'space-y-4 sm:space-y-6'
                }
            >
                {/* Header Section */}
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div>
                        <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                            Pencatatan Stok &amp; Harga Resmi
                        </h1>
                        <p className="mt-0.5 text-xs text-slate-500">
                            Mencegah kesalahan harga dan memantau stok sarana
                            pertanian secara transparan.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setIsPrintPriceListOpen(true)}
                            className="flex min-h-[38px] touch-manipulation items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium whitespace-nowrap text-slate-700 shadow-2xs transition-colors hover:bg-slate-50"
                            title="Cetak daftar harga resmi toko"
                        >
                            <Printer className="h-3.5 w-3.5 text-slate-500" />
                            <span className="hidden sm:inline">
                                Cetak Daftar Harga
                            </span>
                            <span className="sm:hidden">Cetak</span>
                        </button>

                        <a
                            href={inventory.export.url()}
                            className="flex min-h-[38px] touch-manipulation items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium whitespace-nowrap text-slate-700 shadow-2xs transition-colors hover:bg-slate-50"
                            title="Download CSV"
                        >
                            <Download className="h-3.5 w-3.5 text-slate-500" />
                            <span>CSV</span>
                        </a>

                        <button
                            type="button"
                            onClick={openAddModal}
                            className="flex min-h-[38px] touch-manipulation items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold whitespace-nowrap text-white shadow-xs transition-colors hover:bg-emerald-800 active:bg-emerald-900"
                        >
                            <Plus className="h-4 w-4" />
                            <span>Tambah Obat / Pupuk</span>
                        </button>
                    </div>
                </div>

                {/* Filter & Search Bar */}
                <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-3 shadow-2xs sm:p-4">
                    <div className="flex flex-col justify-between gap-2.5 sm:flex-row sm:items-center">
                        <div className="relative flex-1">
                            <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Cari nama, bahan aktif (Mankozeb, Fipronil), atau sasaran hama..."
                                className="min-h-[38px] w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pr-8 pl-9 text-sm transition-colors focus:border-emerald-600 focus:bg-white focus:outline-none"
                            />
                            {searchQuery && (
                                <button
                                    type="button"
                                    onClick={() => setSearchQuery('')}
                                    className="absolute top-1/2 right-3 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600"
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
                                className={`flex min-h-[38px] flex-1 touch-manipulation items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium whitespace-nowrap transition-colors sm:flex-none ${
                                    showLowStockOnly
                                        ? 'border-amber-300 bg-amber-100 font-bold text-amber-900'
                                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                                }`}
                            >
                                <AlertCircle
                                    className={`h-3.5 w-3.5 ${showLowStockOnly ? 'text-amber-700' : 'text-slate-400'}`}
                                />
                                <span>Hanya Stok Menipis</span>
                            </button>

                            <div className="hidden items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 md:flex">
                                <button
                                    type="button"
                                    onClick={() => setDisplayMode('table')}
                                    className={`rounded p-1.5 transition-colors ${
                                        displayMode === 'table' ||
                                        displayMode === 'auto'
                                            ? 'bg-white font-bold text-emerald-800 shadow-2xs'
                                            : 'text-slate-500 hover:text-slate-800'
                                    }`}
                                    title="Tampilan Tabel"
                                >
                                    <List className="h-4 w-4" />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setDisplayMode('cards')}
                                    className={`rounded p-1.5 transition-colors ${
                                        displayMode === 'cards'
                                            ? 'bg-white font-bold text-emerald-800 shadow-2xs'
                                            : 'text-slate-500 hover:text-slate-800'
                                    }`}
                                    title="Tampilan Kartu"
                                >
                                    <Grid className="h-4 w-4" />
                                </button>
                            </div>
                        </div>
                    </div>

                    <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
                        {categoryTabs.map((cat) => (
                            <button
                                key={cat}
                                type="button"
                                onClick={() => setSelectedCategory(cat)}
                                className={`min-h-[34px] touch-manipulation rounded-lg px-3 py-1.5 font-medium whitespace-nowrap transition-colors ${
                                    selectedCategory === cat
                                        ? 'bg-emerald-700 font-semibold text-white shadow-2xs'
                                        : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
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
                        displayMode === 'table'
                            ? 'hidden'
                            : displayMode === 'cards'
                              ? 'block'
                              : 'block md:hidden'
                    }
                >
                    <div
                        className={
                            displayMode === 'cards'
                                ? 'grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3'
                                : 'space-y-3'
                        }
                    >
                        {filteredProducts.length === 0 ? (
                            <div className="col-span-full rounded-xl border border-slate-200 bg-white p-8 text-center text-slate-500">
                                <Package className="mx-auto mb-2 h-10 w-10 text-slate-300" />
                                <p className="text-sm font-medium text-slate-700">
                                    Tidak ada produk yang cocok
                                </p>
                                <p className="mt-1 text-xs text-slate-400">
                                    Coba sesuaikan kata kunci atau filter.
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
                                        className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs"
                                    >
                                        <div className="flex items-start justify-between gap-2">
                                            <div>
                                                <h3 className="text-sm leading-snug font-bold text-slate-900">
                                                    {product.name}
                                                </h3>
                                                <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                                                    <span className="font-mono text-[11px]">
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

                                        {product.activeIngredient && (
                                            <div className="rounded-lg border border-emerald-100 bg-emerald-50/70 p-2 text-xs font-medium text-emerald-900">
                                                Bahan Aktif:{' '}
                                                {product.activeIngredient}
                                            </div>
                                        )}

                                        {product.targetPests && (
                                            <p className="text-[11px] text-slate-600">
                                                <span className="font-medium text-slate-800">
                                                    Sasaran:
                                                </span>{' '}
                                                {product.targetPests}
                                            </p>
                                        )}

                                        {product.productInfoSource && (
                                            <p className="text-[11px] text-slate-500">
                                                Sumber Info:{' '}
                                                {product.productInfoSource}
                                            </p>
                                        )}

                                        <div className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-1 text-xs">
                                            <div>
                                                <span className="block text-[11px] text-slate-400">
                                                    Stok Fisik ({product.unit})
                                                </span>
                                                <div className="mt-1 flex items-center gap-1.5">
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
                                                        className="flex h-7 w-7 touch-manipulation items-center justify-center rounded bg-slate-100 text-slate-700 hover:bg-slate-200"
                                                    >
                                                        <MinusCircle className="h-4 w-4" />
                                                    </button>
                                                    <span
                                                        className={`rounded px-2 py-0.5 font-mono text-sm font-bold ${
                                                            isOut
                                                                ? 'bg-rose-100 text-rose-800'
                                                                : isLow
                                                                  ? 'bg-amber-100 text-amber-900'
                                                                  : 'text-slate-900'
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
                                                        className="flex h-7 w-7 touch-manipulation items-center justify-center rounded bg-slate-100 text-slate-700 hover:bg-slate-200"
                                                    >
                                                        <PlusCircle className="h-4 w-4" />
                                                    </button>
                                                </div>
                                            </div>

                                            <div className="text-right">
                                                <span className="block text-[11px] text-slate-400">
                                                    Harga Jual Resmi
                                                </span>
                                                <div className="mt-0.5 font-mono text-base font-bold text-slate-900 tabular-nums">
                                                    {formatRupiah(
                                                        product.sellingPrice,
                                                    )}
                                                </div>
                                                <div className="font-mono text-[10px] text-emerald-700">
                                                    Modal:{' '}
                                                    {product.costPrice !==
                                                        null && margin !== null
                                                        ? `${formatRupiah(product.costPrice)} (+${margin.marginPct}%)${product.isCostPriceEstimated ? ' · Est' : ''}`
                                                        : 'Belum diisi'}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex items-center justify-between border-t border-slate-100 pt-2 text-xs">
                                            <span className="text-[11px] text-slate-500">
                                                Batas min:{' '}
                                                <strong className="font-mono">
                                                    {product.minStock}
                                                </strong>
                                            </span>
                                            <div className="flex items-center gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        openEditModal(product)
                                                    }
                                                    className="flex items-center gap-1 rounded-md bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700 transition-colors hover:bg-blue-100"
                                                >
                                                    <Edit3 className="h-3.5 w-3.5" />
                                                    <span>Edit</span>
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setDeletingProduct(
                                                            product,
                                                        )
                                                    }
                                                    className="rounded-md p-1.5 text-rose-600 transition-colors hover:bg-rose-50"
                                                >
                                                    <Trash2 className="h-3.5 w-3.5" />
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
                    className={`overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs ${
                        displayMode === 'cards' ? 'hidden' : 'hidden md:block'
                    }`}
                >
                    <div className="overflow-x-auto">
                        <table className="w-full border-collapse text-left text-sm">
                            <thead>
                                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold tracking-wider text-slate-600 uppercase">
                                    <th className="px-4 py-3">
                                        Nama Produk &amp; SKU
                                    </th>
                                    <th className="px-4 py-3">Kategori</th>
                                    <th className="px-4 py-3">Kemasan</th>
                                    <th className="px-4 py-3 text-center">
                                        Stok Fisik
                                    </th>
                                    <th className="px-4 py-3 text-right">
                                        Harga Modal
                                    </th>
                                    <th className="px-4 py-3 text-right">
                                        Harga Jual Resmi
                                    </th>
                                    <th className="px-4 py-3 text-right">
                                        Margin
                                    </th>
                                    <th className="px-4 py-3 text-center">
                                        Aksi
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {filteredProducts.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={8}
                                            className="py-12 text-center text-slate-500"
                                        >
                                            <Package className="mx-auto mb-2 h-10 w-10 text-slate-300" />
                                            <p className="text-sm font-medium text-slate-700">
                                                Tidak ada produk yang cocok
                                                dengan pencarian
                                            </p>
                                            <p className="mt-1 text-xs text-slate-400">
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
                                                className="transition-colors hover:bg-slate-50/70"
                                            >
                                                <td className="px-4 py-3.5">
                                                    <div className="font-semibold text-slate-900">
                                                        {product.name}
                                                    </div>
                                                    <div className="mt-0.5 font-mono text-xs text-slate-500">
                                                        {product.sku}
                                                    </div>
                                                    {product.activeIngredient && (
                                                        <div className="mt-1 text-[11px] font-medium text-emerald-800">
                                                            Bahan Aktif:{' '}
                                                            {
                                                                product.activeIngredient
                                                            }
                                                        </div>
                                                    )}
                                                    {product.targetPests && (
                                                        <div
                                                            className="mt-0.5 max-w-xs truncate text-[11px] text-slate-500"
                                                            title={
                                                                product.targetPests
                                                            }
                                                        >
                                                            Sasaran:{' '}
                                                            {
                                                                product.targetPests
                                                            }
                                                        </div>
                                                    )}
                                                    {product.productInfoSource && (
                                                        <div
                                                            className="mt-0.5 max-w-xs truncate text-[11px] text-slate-400"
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
                                                    <span className="block text-xs font-medium text-slate-800">
                                                        {product.category}
                                                    </span>
                                                </td>

                                                <td className="px-4 py-3.5 text-xs whitespace-nowrap text-slate-600">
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
                                                            className="p-1 text-slate-400 transition-colors hover:text-rose-600"
                                                            title="Kurang 1 unit"
                                                        >
                                                            <MinusCircle className="h-4 w-4" />
                                                        </button>

                                                        <div className="min-w-[48px] text-center">
                                                            <span
                                                                className={`inline-block rounded px-2 py-0.5 font-mono text-sm font-bold ${
                                                                    isOut
                                                                        ? 'bg-rose-100 text-rose-800'
                                                                        : isLow
                                                                          ? 'bg-amber-100 text-amber-900'
                                                                          : 'font-semibold text-slate-900'
                                                                }`}
                                                            >
                                                                {product.stock}
                                                            </span>
                                                            <div className="font-mono text-[10px] text-slate-400">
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
                                                            className="p-1 text-slate-400 transition-colors hover:text-emerald-700"
                                                            title="Tambah 1 unit"
                                                        >
                                                            <PlusCircle className="h-4 w-4" />
                                                        </button>
                                                    </div>
                                                </td>

                                                <td className="px-4 py-3.5 text-right font-mono text-xs whitespace-nowrap text-slate-500 tabular-nums">
                                                    {product.costPrice !==
                                                    null ? (
                                                        <div>
                                                            <span>
                                                                {formatRupiah(
                                                                    product.costPrice,
                                                                )}
                                                            </span>
                                                            {product.isCostPriceEstimated && (
                                                                <span className="block font-sans text-[10px] font-medium text-amber-700">
                                                                    Estimasi
                                                                </span>
                                                            )}
                                                        </div>
                                                    ) : (
                                                        <span className="text-slate-400">
                                                            -
                                                        </span>
                                                    )}
                                                </td>

                                                <td className="px-4 py-3.5 text-right font-mono text-sm font-bold whitespace-nowrap text-slate-900 tabular-nums">
                                                    {formatRupiah(
                                                        product.sellingPrice,
                                                    )}
                                                </td>

                                                <td className="px-4 py-3.5 text-right font-mono text-xs whitespace-nowrap tabular-nums">
                                                    {margin !== null ? (
                                                        <>
                                                            <span className="font-semibold text-emerald-700">
                                                                +
                                                                {formatRupiah(
                                                                    margin.marginRp,
                                                                )}
                                                            </span>
                                                            <div className="text-[10px] text-slate-400">
                                                                (
                                                                {
                                                                    margin.marginPct
                                                                }
                                                                %)
                                                            </div>
                                                        </>
                                                    ) : (
                                                        <span className="text-slate-400">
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
                                                            className="rounded p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-blue-600"
                                                            title="Ubah Data & Harga"
                                                        >
                                                            <Edit3 className="h-3.5 w-3.5" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                setDeletingProduct(
                                                                    product,
                                                                )
                                                            }
                                                            className="rounded p-1.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                                                            title="Hapus Produk"
                                                        >
                                                            <Trash2 className="h-3.5 w-3.5" />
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

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-500">
                        <div>
                            Menampilkan{' '}
                            <strong>{filteredProducts.length}</strong> dari{' '}
                            <strong>{products.length}</strong> produk sarana
                            pertanian
                        </div>
                        <div className="text-[11px] text-slate-400">
                            *Harga jual resmi Toko Ikhsan Tani Cikajang
                            (Terkonfirmasi dengan Pak Usman)
                        </div>
                    </div>
                </div>
            </div>

            {/* Add / Edit Product Modal */}
            {isAddModalOpen && (
                <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-xs sm:p-4">
                    <div className="flex max-h-[92vh] w-full max-w-xl animate-in flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl duration-150 zoom-in-95 fade-in">
                        <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-5 py-4">
                            <div>
                                <h3 className="text-base font-bold text-slate-900">
                                    {editingProduct
                                        ? 'Ubah Data Obat / Pupuk'
                                        : 'Tambah Obat / Pupuk Baru'}
                                </h3>
                                <p className="text-xs text-slate-500">
                                    Data resmi toko sarana pertanian Ikhsan Tani
                                    Cikajang
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsAddModalOpen(false)}
                                className="p-1 text-slate-400 hover:text-slate-600"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <form
                            onSubmit={handleSaveProduct}
                            className="flex-1 space-y-3.5 overflow-y-auto p-4 text-xs sm:p-5"
                        >
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1 block font-medium text-slate-700">
                                        Kode SKU / Barcode
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={form.data.sku}
                                        onChange={(e) =>
                                            form.setData('sku', e.target.value)
                                        }
                                        className="min-h-[38px] w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono focus:border-emerald-600 focus:bg-white focus:outline-none"
                                    />
                                    <InputError
                                        className="mt-1"
                                        message={form.errors.sku}
                                    />
                                </div>

                                <div>
                                    <label className="mb-1 block font-medium text-slate-700">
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
                                        className="min-h-[38px] w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 focus:border-emerald-600 focus:bg-white focus:outline-none"
                                    />
                                    <datalist id="product-category-presets">
                                        {categories.map((cat) => (
                                            <option key={cat} value={cat} />
                                        ))}
                                    </datalist>
                                    <InputError
                                        className="mt-1"
                                        message={form.errors.category}
                                    />
                                </div>

                                <div className="sm:col-span-2">
                                    <label className="mb-1 block font-medium text-slate-700">
                                        Nama Produk Dagang
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        placeholder="Contoh: Antracol 70 WP / NPK Mutiara 16-16-16"
                                        value={form.data.name}
                                        onChange={(e) =>
                                            form.setData('name', e.target.value)
                                        }
                                        className="min-h-[38px] w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold focus:border-emerald-600 focus:bg-white focus:outline-none"
                                    />
                                    <InputError
                                        className="mt-1"
                                        message={form.errors.name}
                                    />
                                </div>

                                <div>
                                    <label className="mb-1 block font-medium text-slate-700">
                                        Bahan Aktif
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="Contoh: Propineb 70% / Fipronil 50 g/l"
                                        value={form.data.active_ingredient}
                                        onChange={(e) =>
                                            form.setData(
                                                'active_ingredient',
                                                e.target.value,
                                            )
                                        }
                                        className="min-h-[38px] w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 focus:border-emerald-600 focus:bg-white focus:outline-none"
                                    />
                                    <InputError
                                        className="mt-1"
                                        message={form.errors.active_ingredient}
                                    />
                                </div>

                                <div>
                                    <label className="mb-1 block font-medium text-slate-700">
                                        Satuan Kemasan
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        placeholder="Contoh: Bungkus 500 gr / Botol 250 ml / Zak 50 kg"
                                        value={form.data.unit}
                                        onChange={(e) =>
                                            form.setData('unit', e.target.value)
                                        }
                                        className="min-h-[38px] w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 focus:border-emerald-600 focus:bg-white focus:outline-none"
                                    />
                                    <InputError
                                        className="mt-1"
                                        message={form.errors.unit}
                                    />
                                </div>

                                <div>
                                    <label className="mb-1 block font-medium text-slate-700">
                                        Harga Modal / Kulakan (Rp, opsional)
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        placeholder="Kosongkan jika belum ada"
                                        value={form.data.cost_price ?? ''}
                                        onChange={(e) =>
                                            form.setData(
                                                'cost_price',
                                                e.target.value === ''
                                                    ? null
                                                    : Number(e.target.value),
                                            )
                                        }
                                        className="min-h-[38px] w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono focus:border-emerald-600 focus:bg-white focus:outline-none"
                                    />
                                    <InputError
                                        className="mt-1"
                                        message={form.errors.cost_price}
                                    />
                                </div>

                                <div>
                                    <label className="mb-1 block font-medium text-slate-700">
                                        Harga Jual Resmi Toko (Rp)
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        required
                                        value={form.data.selling_price}
                                        onChange={(e) =>
                                            form.setData(
                                                'selling_price',
                                                Number(e.target.value),
                                            )
                                        }
                                        className="min-h-[38px] w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono font-bold text-emerald-800 focus:border-emerald-600 focus:bg-white focus:outline-none"
                                    />
                                    {form.data.cost_price !== null &&
                                        form.data.selling_price <
                                            form.data.cost_price && (
                                            <p className="mt-1 text-[11px] font-medium text-rose-600">
                                                Peringatan: Harga jual di bawah
                                                harga modal (potensi rugi)!
                                            </p>
                                        )}
                                    <InputError
                                        className="mt-1"
                                        message={form.errors.selling_price}
                                    />
                                </div>

                                <div>
                                    <label className="mb-1 block font-medium text-slate-700">
                                        Stok Fisik Saat Ini
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        required
                                        value={form.data.stock}
                                        onChange={(e) =>
                                            form.setData(
                                                'stock',
                                                Number(e.target.value),
                                            )
                                        }
                                        className="min-h-[38px] w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono focus:border-emerald-600 focus:bg-white focus:outline-none"
                                    />
                                    <InputError
                                        className="mt-1"
                                        message={form.errors.stock}
                                    />
                                </div>

                                <div>
                                    <label className="mb-1 block font-medium text-slate-700">
                                        Batas Minimal Stok (Alert)
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        required
                                        value={form.data.min_stock}
                                        onChange={(e) =>
                                            form.setData(
                                                'min_stock',
                                                Number(e.target.value),
                                            )
                                        }
                                        className="min-h-[38px] w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono focus:border-emerald-600 focus:bg-white focus:outline-none"
                                    />
                                    <InputError
                                        className="mt-1"
                                        message={form.errors.min_stock}
                                    />
                                </div>

                                <div className="sm:col-span-2">
                                    <label className="mb-1 block font-medium text-slate-700">
                                        Hama / Penyakit Sasaran Petani
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="Contoh: Ulat grayak kol, busuk buah cabai, wereng batang padi"
                                        value={form.data.target_pests}
                                        onChange={(e) =>
                                            form.setData(
                                                'target_pests',
                                                e.target.value,
                                            )
                                        }
                                        className="min-h-[38px] w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 focus:border-emerald-600 focus:bg-white focus:outline-none"
                                    />
                                    <InputError
                                        className="mt-1"
                                        message={form.errors.target_pests}
                                    />
                                </div>

                                <div className="sm:col-span-2">
                                    <label className="mb-1 block font-medium text-slate-700">
                                        Sumber Informasi Produk (opsional)
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="Contoh: Label Kemasan Resmi Bayer / Portal Kementan"
                                        value={form.data.product_info_source}
                                        onChange={(e) =>
                                            form.setData(
                                                'product_info_source',
                                                e.target.value,
                                            )
                                        }
                                        className="min-h-[38px] w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 focus:border-emerald-600 focus:bg-white focus:outline-none"
                                    />
                                    <InputError
                                        className="mt-1"
                                        message={
                                            form.errors.product_info_source
                                        }
                                    />
                                </div>

                                <div className="flex flex-wrap gap-4 rounded-lg border border-slate-200 bg-slate-50 p-3 sm:col-span-2">
                                    <label className="flex cursor-pointer items-center gap-2 text-slate-700">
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
                                            className="rounded border-slate-300 text-emerald-700"
                                        />
                                        <span>Harga modal masih estimasi</span>
                                    </label>
                                </div>
                            </div>

                            <div className="flex shrink-0 items-center justify-end gap-2 border-t border-slate-200 pt-4">
                                <button
                                    type="button"
                                    onClick={() => setIsAddModalOpen(false)}
                                    className="min-h-[38px] rounded-lg px-4 py-2 font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-800"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={form.processing}
                                    className="min-h-[38px] rounded-lg bg-emerald-700 px-5 py-2 font-semibold text-white shadow-xs transition-colors hover:bg-emerald-800 active:bg-emerald-900 disabled:opacity-60"
                                >
                                    {form.processing
                                        ? 'Menyimpan...'
                                        : editingProduct
                                          ? 'Simpan Perubahan'
                                          : 'Tambahkan ke Inventaris'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Stock Adjustment Confirmation Modal */}
            {adjustingProduct && (
                <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
                    <div className="w-full max-w-sm space-y-4 rounded-xl border border-slate-200 bg-white p-5 text-xs shadow-xl">
                        <h3 className="text-sm font-bold text-slate-900">
                            Sesuaikan Stok: {adjustingProduct.product.name}
                        </h3>

                        <p className="text-slate-600">
                            Apakah Anda ingin mengubah jumlah stok fisik barang
                            ini?
                        </p>

                        <div className="flex items-center justify-center gap-3 rounded-lg border border-slate-200 bg-slate-50 py-3 font-mono text-base">
                            <span>
                                Stok Awal:{' '}
                                <strong>
                                    {adjustingProduct.product.stock}
                                </strong>
                            </span>
                            <span>→</span>
                            <span className="font-bold text-emerald-700">
                                {Math.max(
                                    0,
                                    adjustingProduct.product.stock +
                                        adjustingProduct.delta,
                                )}
                            </span>
                        </div>

                        <div className="flex items-center justify-end gap-2 pt-2">
                            <button
                                type="button"
                                onClick={() => setAdjustingProduct(null)}
                                className="min-h-[38px] rounded-lg px-3.5 py-2 text-slate-600 hover:bg-slate-100"
                            >
                                Batal
                            </button>
                            <button
                                type="button"
                                onClick={handleConfirmStockAdjustment}
                                className="min-h-[38px] rounded-lg bg-emerald-700 px-4 py-2 font-semibold text-white shadow-xs hover:bg-emerald-800"
                            >
                                Simpan Penyesuaian
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Delete Confirmation Modal */}
            {deletingProduct && (
                <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
                    <div className="w-full max-w-sm space-y-4 rounded-xl border border-slate-200 bg-white p-5 text-xs shadow-xl">
                        <h3 className="text-sm font-bold text-slate-900">
                            Hapus Produk dari Inventaris?
                        </h3>
                        <p className="text-slate-600">
                            Apakah Anda yakin ingin menghapus produk{' '}
                            <strong>{deletingProduct.name}</strong> (
                            <span className="font-mono">
                                {deletingProduct.sku}
                            </span>
                            )? Riwayat transaksi lama tetap aman tersimpan.
                        </p>
                        <div className="flex items-center justify-end gap-2 pt-2">
                            <button
                                type="button"
                                onClick={() => setDeletingProduct(null)}
                                className="min-h-[38px] rounded-lg px-3.5 py-2 text-slate-600 hover:bg-slate-100"
                            >
                                Batal
                            </button>
                            <button
                                type="button"
                                onClick={handleConfirmDelete}
                                className="min-h-[38px] rounded-lg bg-rose-600 px-4 py-2 font-semibold text-white shadow-xs hover:bg-rose-700"
                            >
                                Hapus Produk
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Printable Official Price List Modal */}
            {isPrintPriceListOpen && (
                <div className="print-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-xs sm:p-4">
                    <div className="print-modal-card flex max-h-[92vh] w-full max-w-3xl flex-col rounded-xl border border-slate-200 bg-white shadow-2xl">
                        <div className="no-print flex shrink-0 items-center justify-between border-b border-slate-200 px-5 py-3.5">
                            <div>
                                <h3 className="text-sm font-bold text-slate-900 sm:text-base">
                                    Daftar Harga Resmi {store.name}
                                </h3>
                                <p className="text-[11px] text-slate-500">
                                    Siap cetak untuk dipajang di etalase toko di
                                    Cikajang Garut
                                </p>
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => window.print()}
                                    className="flex min-h-[38px] items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                                >
                                    <Printer className="h-4 w-4" />
                                    <span>Cetak</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() =>
                                        setIsPrintPriceListOpen(false)
                                    }
                                    className="p-1.5 text-slate-400 hover:text-slate-600"
                                >
                                    <X className="h-5 w-5" />
                                </button>
                            </div>
                        </div>

                        <div className="space-y-4 overflow-y-auto p-4 font-sans text-xs sm:p-6">
                            <div className="border-b-2 border-slate-900 pb-3 text-center">
                                <h2 className="text-lg font-bold tracking-wider text-slate-900 uppercase sm:text-xl">
                                    {store.name}
                                </h2>
                                <p className="text-xs font-medium text-slate-600">
                                    {store.address} · Telp: {store.phone}
                                </p>
                                <p className="mt-0.5 text-[11px] text-slate-500 italic">
                                    Daftar Harga Resmi Obat Hama Tanaman, Jamur
                                    &amp; Pupuk (Update:{' '}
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
                                    *Harga resmi transparan untuk para petani.
                                </span>
                                <span>
                                    Penanggung Jawab: {store.owner_name}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
