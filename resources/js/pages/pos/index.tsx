import { Head, router, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowRight,
    Banknote,
    Check,
    CreditCard,
    History,
    Landmark,
    MapPin,
    Minus,
    Package,
    Plus,
    Receipt,
    Search,
    ShoppingCart,
    Trash2,
    User,
    X,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { useEffect, useMemo, useState } from 'react';
import InputError from '@/components/input-error';
import { OfficialReceiptModal } from '@/components/official-receipt-modal';
import { addDaysIsoDate, formatRupiah } from '@/lib/format';
import pos from '@/routes/pos';
import type {
    PaymentMethod,
    Product,
    ProductCategory,
    Transaction,
} from '@/types';

type PosIndexProps = {
    products: Product[];
    categories: ProductCategory[];
    recentTransactions: Transaction[];
    selectedReceipt: Transaction | null;
    preselectedProductId: number | null;
};

const VILLAGE_PRESETS = [
    'Kp. Cihideung Sasak',
    'Desa Simpang',
    'Kp. Pasir Muncang',
    'Desa Girijaya',
    'Kp. Barusuda',
];

export default function PosIndex({
    products,
    categories,
    recentTransactions,
    selectedReceipt,
    preselectedProductId,
}: PosIndexProps) {
    const { errors } = usePage().props;

    const [mobilePosTab, setMobilePosTab] = useState<'catalog' | 'cart'>(
        'catalog',
    );
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCategory, setSelectedCategory] = useState<string>('Semua');

    const [cart, setCart] = useState<{ product: Product; quantity: number }[]>(
        () => {
            if (preselectedProductId === null) {
                return [];
            }
            const found = products.find(
                (p) => p.id === preselectedProductId && p.stock > 0,
            );
            return found ? [{ product: found, quantity: 1 }] : [];
        },
    );

    const [customerName, setCustomerName] = useState('');
    const [customerVillage, setCustomerVillage] = useState(VILLAGE_PRESETS[0]);
    const [customVillage, setCustomVillage] = useState('');
    const [customerPhone, setCustomerPhone] = useState('');
    const [cropType, setCropType] = useState('');
    const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
    const [amountPaid, setAmountPaid] = useState<number>(0);
    const [dueDate, setDueDate] = useState<string>(() => addDaysIsoDate(30));
    const [notes, setNotes] = useState('');
    const [clientError, setClientError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const [activeReceipt, setActiveReceipt] = useState<Transaction | null>(
        selectedReceipt,
    );
    const [isHistoryOpen, setIsHistoryOpen] = useState(false);

    useEffect(() => {
        setActiveReceipt(selectedReceipt);
    }, [selectedReceipt]);

    const categoryTabs = useMemo(() => ['Semua', ...categories], [categories]);

    const totalAmount = useMemo(
        () =>
            cart.reduce(
                (acc, item) => acc + item.product.sellingPrice * item.quantity,
                0,
            ),
        [cart],
    );

    const cartItemsCount = useMemo(
        () => cart.reduce((acc, item) => acc + item.quantity, 0),
        [cart],
    );

    const effectiveAmountPaid =
        paymentMethod === 'transfer' ? totalAmount : amountPaid;

    const debtAmount = useMemo(() => {
        if (paymentMethod === 'debt') {
            return Math.max(0, totalAmount - amountPaid);
        }
        return 0;
    }, [paymentMethod, totalAmount, amountPaid]);

    const changeAmount = useMemo(() => {
        if (paymentMethod === 'cash') {
            return Math.max(0, amountPaid - totalAmount);
        }
        return 0;
    }, [paymentMethod, totalAmount, amountPaid]);

    const filteredProducts = useMemo(() => {
        const keyword = searchQuery.trim().toLowerCase();

        return products.filter((product) => {
            const matchSearch =
                keyword === '' ||
                product.name.toLowerCase().includes(keyword) ||
                product.sku.toLowerCase().includes(keyword) ||
                (product.activeIngredient ?? '')
                    .toLowerCase()
                    .includes(keyword);

            const matchCategory =
                selectedCategory === 'Semua' ||
                product.category === selectedCategory;

            return matchSearch && matchCategory;
        });
    }, [products, searchQuery, selectedCategory]);

    const addToCart = (product: Product) => {
        if (product.stock <= 0) return;
        setClientError(null);

        setCart((prev) => {
            const existing = prev.find(
                (item) => item.product.id === product.id,
            );
            if (existing) {
                if (existing.quantity >= product.stock) {
                    setClientError(
                        `Stok produk ${product.name} hanya tersedia ${product.stock} ${product.unit}.`,
                    );
                    return prev;
                }
                return prev.map((item) =>
                    item.product.id === product.id
                        ? { ...item, quantity: item.quantity + 1 }
                        : item,
                );
            }
            return [...prev, { product, quantity: 1 }];
        });
    };

    const updateQuantity = (productId: number, newQty: number) => {
        const product = products.find((p) => p.id === productId);
        if (!product) return;

        setClientError(null);

        if (newQty <= 0) {
            removeFromCart(productId);
            return;
        }

        if (newQty > product.stock) {
            setClientError(
                `Stok produk ${product.name} hanya tersisa ${product.stock} unit.`,
            );
            return;
        }

        setCart((prev) =>
            prev.map((item) =>
                item.product.id === productId
                    ? { ...item, quantity: newQty }
                    : item,
            ),
        );
    };

    const removeFromCart = (productId: number) => {
        setCart((prev) => prev.filter((item) => item.product.id !== productId));
    };

    const clearCart = () => {
        setCart([]);
        setAmountPaid(0);
        setNotes('');
        setCropType('');
        setClientError(null);
    };

    const handleCheckout = (e: FormEvent) => {
        e.preventDefault();
        setClientError(null);

        if (cart.length === 0) {
            setClientError('Pilih minimal satu produk ke keranjang belanja.');
            return;
        }

        if (!customerName.trim()) {
            setClientError('Masukkan nama petani / pembeli.');
            return;
        }

        if (paymentMethod === 'cash' && amountPaid < totalAmount) {
            setClientError(
                'Nominal uang tunai yang diterima kurang dari total belanja.',
            );
            return;
        }

        if (paymentMethod === 'debt' && amountPaid >= totalAmount) {
            setClientError(
                'Jika uang muka sudah melunasi total belanja, pilih metode Tunai atau Transfer.',
            );
            return;
        }

        const resolvedVillage =
            customerVillage === '__custom__'
                ? customVillage.trim() || 'Cikajang, Garut'
                : customerVillage;

        setIsSubmitting(true);

        router.post(
            pos.transactions.store.url(),
            {
                customer_name: customerName.trim(),
                customer_village: resolvedVillage,
                customer_phone: customerPhone.trim() || null,
                payment_method: paymentMethod,
                amount_paid: effectiveAmountPaid,
                due_date: paymentMethod === 'debt' ? dueDate : null,
                crop_type:
                    paymentMethod === 'debt' ? cropType.trim() || null : null,
                notes: notes.trim() || null,
                items: cart.map((item) => ({
                    product_id: item.product.id,
                    quantity: item.quantity,
                })),
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    clearCart();
                    setCustomerName('');
                    setCustomerPhone('');
                    setCustomVillage('');
                    setMobilePosTab('catalog');
                },
                onFinish: () => {
                    setIsSubmitting(false);
                },
            },
        );
    };

    const closeReceipt = () => {
        setActiveReceipt(null);
        if (selectedReceipt !== null) {
            router.get(
                pos.index.url(),
                {},
                { replace: true, preserveState: true },
            );
        }
    };

    return (
        <div>
            <Head title="Kasir & Bon Petani" />

            <div
                className={
                    activeReceipt !== null ? 'no-print space-y-4' : 'space-y-4'
                }
            >
                {/* Header */}
                <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                    <div>
                        <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                            Kasir Penjualan &amp; Bon Petani
                        </h1>
                        <p className="text-xs text-slate-500">
                            Transaksi cepat dengan akurasi harga resmi dan
                            dukungan pembayaran tempo utang petani.
                        </p>
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setIsHistoryOpen(true)}
                            className="flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-2xs transition-colors hover:bg-slate-50"
                        >
                            <History className="h-3.5 w-3.5 text-slate-500" />
                            <span>
                                Riwayat Nota ({recentTransactions.length})
                            </span>
                        </button>
                    </div>
                </div>

                {/* Mobile/Tablet Segmented Switcher */}
                <div className="flex w-full items-center rounded-xl bg-slate-100 p-1 text-xs font-medium sm:w-auto lg:hidden">
                    <button
                        type="button"
                        onClick={() => setMobilePosTab('catalog')}
                        className={`flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-lg px-4 py-2 transition-all sm:flex-none ${
                            mobilePosTab === 'catalog'
                                ? 'bg-white font-bold text-emerald-800 shadow-2xs'
                                : 'text-slate-600 hover:text-slate-900'
                        }`}
                    >
                        <Package className="h-4 w-4" />
                        <span>Katalog Obat &amp; Pupuk</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => setMobilePosTab('cart')}
                        className={`relative flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-lg px-4 py-2 transition-all sm:flex-none ${
                            mobilePosTab === 'cart'
                                ? 'bg-white font-bold text-emerald-800 shadow-2xs'
                                : 'text-slate-600 hover:text-slate-900'
                        }`}
                    >
                        <ShoppingCart className="h-4 w-4" />
                        <span>Keranjang</span>
                        {cartItemsCount > 0 && (
                            <span className="ml-1 rounded-full bg-emerald-700 px-1.5 py-0.5 font-mono text-[11px] font-bold text-white">
                                {cartItemsCount}
                            </span>
                        )}
                    </button>
                </div>

                {/* Main POS Interface */}
                <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
                    {/* Left Column: Product Grid */}
                    <div
                        className={`space-y-4 ${
                            mobilePosTab === 'catalog'
                                ? 'block'
                                : 'hidden lg:block'
                        } lg:col-span-7`}
                    >
                        <div className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3 shadow-2xs">
                            <div className="relative">
                                <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) =>
                                        setSearchQuery(e.target.value)
                                    }
                                    placeholder="Cari obat tanaman atau pupuk..."
                                    className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm transition-colors focus:border-emerald-600 focus:bg-white focus:outline-none"
                                />
                            </div>

                            <div className="no-scrollbar flex items-center gap-1 overflow-x-auto pb-1 text-xs">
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

                        <div className="grid max-h-[640px] grid-cols-1 gap-3 overflow-y-auto pr-1 sm:grid-cols-2">
                            {filteredProducts.map((product) => {
                                const inCart = cart.find(
                                    (item) => item.product.id === product.id,
                                );
                                const isOutOfStock = product.stock <= 0;

                                return (
                                    <button
                                        key={product.id}
                                        type="button"
                                        disabled={isOutOfStock}
                                        onClick={() => addToCart(product)}
                                        className={`flex min-h-[120px] touch-manipulation flex-col justify-between rounded-xl border p-3.5 text-left transition-all ${
                                            isOutOfStock
                                                ? 'cursor-not-allowed border-slate-200 bg-slate-100/60 opacity-60'
                                                : inCart
                                                  ? 'cursor-pointer border-emerald-500 bg-emerald-50/70 shadow-2xs ring-1 ring-emerald-500/30'
                                                  : 'cursor-pointer border-slate-200 bg-white hover:border-emerald-400 hover:shadow-2xs'
                                        }`}
                                    >
                                        <div className="w-full">
                                            <div className="mb-1 flex items-start justify-between gap-1">
                                                <span className="line-clamp-1 text-xs font-semibold text-slate-900 sm:text-sm">
                                                    {product.name}
                                                </span>
                                                <span
                                                    className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] ${
                                                        isOutOfStock
                                                            ? 'bg-rose-100 font-bold text-rose-800'
                                                            : product.stock <=
                                                                product.minStock
                                                              ? 'bg-amber-100 font-semibold text-amber-900'
                                                              : 'bg-slate-100 text-slate-600'
                                                    }`}
                                                >
                                                    Stok {product.stock}
                                                </span>
                                            </div>

                                            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                                                <span>{product.category}</span>
                                                <span aria-hidden="true">
                                                    ·
                                                </span>
                                                <span>{product.unit}</span>
                                            </div>

                                            {product.activeIngredient && (
                                                <p className="mt-1 line-clamp-1 text-[10px] font-medium text-emerald-800">
                                                    {product.activeIngredient}
                                                </p>
                                            )}
                                        </div>

                                        <div className="mt-3 flex w-full items-center justify-between border-t border-slate-100 pt-2">
                                            <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                                                {formatRupiah(
                                                    product.sellingPrice,
                                                )}
                                            </span>

                                            {inCart ? (
                                                <span className="flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-1 font-mono text-xs font-bold text-emerald-700">
                                                    <Check className="h-3 w-3" />
                                                    <span>
                                                        +{inCart.quantity} di
                                                        keranjang
                                                    </span>
                                                </span>
                                            ) : (
                                                <span className="rounded-md bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700 transition-colors">
                                                    + Tambah
                                                </span>
                                            )}
                                        </div>
                                    </button>
                                );
                            })}
                        </div>

                        {cartItemsCount > 0 && mobilePosTab === 'catalog' && (
                            <div className="sticky bottom-20 z-30 animate-in pt-2 duration-150 fade-in slide-in-from-bottom-2 lg:hidden">
                                <button
                                    type="button"
                                    onClick={() => setMobilePosTab('cart')}
                                    className="flex w-full items-center justify-between rounded-xl bg-emerald-800 p-3.5 text-xs font-bold text-white shadow-lg hover:bg-emerald-900 sm:text-sm"
                                >
                                    <div className="flex items-center gap-2">
                                        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-600 font-mono text-xs">
                                            {cartItemsCount}
                                        </div>
                                        <span>
                                            {cartItemsCount} Produk di Keranjang
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span className="font-mono text-base font-extrabold">
                                            {formatRupiah(totalAmount)}
                                        </span>
                                        <ArrowRight className="h-4 w-4" />
                                    </div>
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Right Column: Active Cart & Checkout */}
                    <div
                        className={`space-y-4 ${
                            mobilePosTab === 'cart'
                                ? 'block'
                                : 'hidden lg:block'
                        } flex flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-2xs sm:p-5 lg:col-span-5`}
                    >
                        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                            <div className="flex items-center gap-2">
                                <ShoppingCart className="h-5 w-5 text-emerald-700" />
                                <h2 className="text-base font-bold text-slate-900">
                                    Keranjang Transaksi
                                </h2>
                                {cartItemsCount > 0 && (
                                    <span className="font-mono text-xs font-semibold text-slate-500">
                                        ({cartItemsCount} item)
                                    </span>
                                )}
                            </div>
                            {cart.length > 0 && (
                                <button
                                    type="button"
                                    onClick={clearCart}
                                    className="p-1 text-xs font-medium text-rose-600 hover:text-rose-800"
                                >
                                    Kosongkan
                                </button>
                            )}
                        </div>

                        <div className="max-h-[280px] space-y-2 divide-y divide-slate-100 overflow-y-auto pr-1">
                            {cart.length === 0 ? (
                                <div className="py-10 text-center text-slate-400">
                                    <ShoppingCart className="mx-auto mb-2 h-8 w-8 opacity-30" />
                                    <p className="text-xs font-medium text-slate-600">
                                        Keranjang masih kosong
                                    </p>
                                    <p className="mt-0.5 text-[11px] text-slate-400">
                                        Pilih obat atau pupuk dari katalog untuk
                                        memulai transaksi.
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setMobilePosTab('catalog')
                                        }
                                        className="mt-3 rounded-lg bg-emerald-50 px-4 py-1.5 text-xs font-semibold text-emerald-700 lg:hidden"
                                    >
                                        Buka Katalog Produk
                                    </button>
                                </div>
                            ) : (
                                cart.map((item) => (
                                    <div
                                        key={item.product.id}
                                        className="flex items-center justify-between gap-2 pt-2 pb-2"
                                    >
                                        <div className="min-w-0 flex-1">
                                            <div className="truncate text-xs font-semibold text-slate-900">
                                                {item.product.name}
                                            </div>
                                            <div className="font-mono text-[11px] text-slate-500">
                                                {formatRupiah(
                                                    item.product.sellingPrice,
                                                )}{' '}
                                                / {item.product.unit}
                                            </div>
                                        </div>

                                        <div className="flex shrink-0 items-center gap-1">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    updateQuantity(
                                                        item.product.id,
                                                        item.quantity - 1,
                                                    )
                                                }
                                                className="flex h-7 min-h-[32px] w-7 min-w-[32px] touch-manipulation items-center justify-center rounded-md bg-slate-100 text-slate-700 hover:bg-slate-200 active:bg-slate-300 sm:h-6 sm:w-6"
                                                title="Kurangi"
                                            >
                                                <Minus className="h-3.5 w-3.5" />
                                            </button>
                                            <span className="w-7 text-center font-mono text-xs font-bold text-slate-900">
                                                {item.quantity}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    updateQuantity(
                                                        item.product.id,
                                                        item.quantity + 1,
                                                    )
                                                }
                                                className="flex h-7 min-h-[32px] w-7 min-w-[32px] touch-manipulation items-center justify-center rounded-md bg-slate-100 text-slate-700 hover:bg-slate-200 active:bg-slate-300 sm:h-6 sm:w-6"
                                                title="Tambah"
                                            >
                                                <Plus className="h-3.5 w-3.5" />
                                            </button>
                                        </div>

                                        <div className="min-w-[75px] shrink-0 text-right">
                                            <div className="font-mono text-xs font-bold text-slate-900 tabular-nums">
                                                {formatRupiah(
                                                    item.product.sellingPrice *
                                                        item.quantity,
                                                )}
                                            </div>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() =>
                                                removeFromCart(item.product.id)
                                            }
                                            className="touch-manipulation p-1.5 text-slate-300 hover:text-rose-600"
                                            title="Hapus"
                                        >
                                            <Trash2 className="h-3.5 w-3.5" />
                                        </button>
                                    </div>
                                ))
                            )}
                        </div>

                        <div className="space-y-1 border-t border-slate-200 pt-3 text-xs">
                            <div className="flex items-baseline justify-between pt-1">
                                <span className="text-sm font-bold text-slate-900">
                                    Total Belanja
                                </span>
                                <span className="font-mono text-xl font-bold text-emerald-800 tabular-nums">
                                    {formatRupiah(totalAmount)}
                                </span>
                            </div>
                        </div>

                        {(clientError || errors.items) && (
                            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                                {clientError ?? errors.items}
                            </div>
                        )}

                        <form
                            onSubmit={handleCheckout}
                            className="space-y-3 pt-1 text-xs"
                        >
                            <div>
                                <label className="mb-1 flex items-center gap-1 font-medium text-slate-700">
                                    <User className="h-3.5 w-3.5 text-slate-400" />
                                    <span>Nama Petani / Pembeli *</span>
                                </label>
                                <input
                                    type="text"
                                    required
                                    placeholder="Contoh: Pak Somantri / Mang Ujang"
                                    value={customerName}
                                    onChange={(e) =>
                                        setCustomerName(e.target.value)
                                    }
                                    className="min-h-[38px] w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold focus:border-emerald-600 focus:bg-white focus:outline-none"
                                />
                                <InputError
                                    className="mt-1"
                                    message={errors.customer_name}
                                />
                            </div>

                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1 flex items-center gap-1 font-medium text-slate-700">
                                        <MapPin className="h-3.5 w-3.5 text-slate-400" />
                                        <span>Dusun / Desa</span>
                                    </label>
                                    <select
                                        value={customerVillage}
                                        onChange={(e) =>
                                            setCustomerVillage(e.target.value)
                                        }
                                        className="min-h-[38px] w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-2 text-xs focus:border-emerald-600 focus:outline-none"
                                    >
                                        {VILLAGE_PRESETS.map((v) => (
                                            <option key={v} value={v}>
                                                {v}
                                            </option>
                                        ))}
                                        <option value="__custom__">
                                            Dusun / Desa Lainnya...
                                        </option>
                                    </select>
                                    {customerVillage === '__custom__' && (
                                        <input
                                            type="text"
                                            placeholder="Ketik nama dusun/desa..."
                                            value={customVillage}
                                            onChange={(e) =>
                                                setCustomVillage(e.target.value)
                                            }
                                            className="mt-1.5 min-h-[36px] w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs focus:border-emerald-600 focus:outline-none"
                                        />
                                    )}
                                </div>

                                <div>
                                    <label className="mb-1 block font-medium text-slate-700">
                                        No. WhatsApp Petani
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="08xxxxxxxxxx"
                                        value={customerPhone}
                                        onChange={(e) =>
                                            setCustomerPhone(e.target.value)
                                        }
                                        className="min-h-[38px] w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs focus:border-emerald-600 focus:outline-none"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="mb-1 block font-medium text-slate-700">
                                    Metode Pembayaran
                                </label>
                                <div className="grid grid-cols-3 gap-1.5">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setPaymentMethod('cash');
                                            setAmountPaid(totalAmount);
                                            setClientError(null);
                                        }}
                                        className={`flex min-h-[40px] touch-manipulation items-center justify-center gap-1.5 rounded-lg border px-2 py-2 text-xs font-medium transition-colors ${
                                            paymentMethod === 'cash'
                                                ? 'border-emerald-700 bg-emerald-700 font-semibold text-white'
                                                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                                        }`}
                                    >
                                        <Banknote className="h-3.5 w-3.5" />
                                        <span>Tunai</span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => {
                                            setPaymentMethod('transfer');
                                            setAmountPaid(totalAmount);
                                            setClientError(null);
                                        }}
                                        className={`flex min-h-[40px] touch-manipulation items-center justify-center gap-1.5 rounded-lg border px-2 py-2 text-xs font-medium transition-colors ${
                                            paymentMethod === 'transfer'
                                                ? 'border-emerald-700 bg-emerald-700 font-semibold text-white'
                                                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                                        }`}
                                    >
                                        <Landmark className="h-3.5 w-3.5" />
                                        <span>Transfer</span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => {
                                            setPaymentMethod('debt');
                                            setAmountPaid(0);
                                            setClientError(null);
                                        }}
                                        className={`flex min-h-[40px] touch-manipulation items-center justify-center gap-1.5 rounded-lg border px-2 py-2 text-xs font-medium transition-colors ${
                                            paymentMethod === 'debt'
                                                ? 'border-amber-700 bg-amber-700 font-semibold text-white'
                                                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                                        }`}
                                    >
                                        <CreditCard className="h-3.5 w-3.5" />
                                        <span>Tempo (Bon)</span>
                                    </button>
                                </div>
                            </div>

                            {paymentMethod === 'cash' && (
                                <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                                    <div className="flex items-center justify-between">
                                        <label className="font-medium text-slate-700">
                                            Uang Tunai Diterima (Rp)
                                        </label>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setAmountPaid(totalAmount)
                                            }
                                            className="p-1 text-[11px] font-semibold text-emerald-700 hover:underline"
                                        >
                                            Uang Pas
                                        </button>
                                    </div>
                                    <input
                                        type="number"
                                        min="0"
                                        value={amountPaid || ''}
                                        onChange={(e) =>
                                            setAmountPaid(
                                                Number(e.target.value),
                                            )
                                        }
                                        placeholder="Masukkan nominal uang"
                                        className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm font-bold text-slate-900 focus:border-emerald-600 focus:outline-none"
                                    />
                                    <InputError message={errors.amount_paid} />

                                    <div className="no-scrollbar flex gap-1.5 overflow-x-auto pt-1">
                                        {[
                                            50000, 100000, 200000, 500000,
                                            1000000,
                                        ].map((nom) => (
                                            <button
                                                key={nom}
                                                type="button"
                                                onClick={() =>
                                                    setAmountPaid(nom)
                                                }
                                                className="min-h-[34px] touch-manipulation rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-[11px] whitespace-nowrap hover:bg-slate-100 active:bg-slate-200"
                                            >
                                                {nom >= 1000000
                                                    ? `${nom / 1000000} Jt`
                                                    : `${nom / 1000} Rb`}
                                            </button>
                                        ))}
                                    </div>

                                    <div className="flex items-center justify-between pt-2 text-xs font-semibold">
                                        <span className="text-slate-600">
                                            Kembalian:
                                        </span>
                                        <span
                                            className={`font-mono ${changeAmount > 0 ? 'text-sm font-bold text-emerald-700' : 'text-slate-800'}`}
                                        >
                                            {formatRupiah(changeAmount)}
                                        </span>
                                    </div>
                                </div>
                            )}

                            {paymentMethod === 'transfer' && (
                                <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 text-xs">
                                    <span className="font-medium text-emerald-900">
                                        Nominal Transfer / QRIS Lunas:
                                    </span>
                                    <span className="font-mono text-sm font-bold text-emerald-800">
                                        {formatRupiah(totalAmount)}
                                    </span>
                                </div>
                            )}

                            {paymentMethod === 'debt' && (
                                <div className="space-y-2 rounded-lg border border-amber-200 bg-amber-50 p-3">
                                    <div className="flex items-center gap-1.5 font-semibold text-amber-900">
                                        <AlertTriangle className="h-3.5 w-3.5 text-amber-700" />
                                        <span>Pencatatan Bon Tempo Petani</span>
                                    </div>

                                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                        <div>
                                            <label className="mb-1 block text-[11px] font-medium text-slate-700">
                                                Uang Muka / DP (Rp)
                                            </label>
                                            <input
                                                type="number"
                                                min="0"
                                                value={amountPaid}
                                                onChange={(e) =>
                                                    setAmountPaid(
                                                        Number(e.target.value),
                                                    )
                                                }
                                                className="min-h-[38px] w-full rounded border border-amber-300 bg-white px-2 py-2 font-mono text-xs focus:outline-none"
                                            />
                                        </div>

                                        <div>
                                            <label className="mb-1 block text-[11px] font-medium text-slate-700">
                                                Jatuh Tempo Panen
                                            </label>
                                            <input
                                                type="date"
                                                value={dueDate}
                                                onChange={(e) =>
                                                    setDueDate(e.target.value)
                                                }
                                                className="min-h-[38px] w-full rounded border border-amber-300 bg-white px-2 py-2 text-xs focus:outline-none"
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <label className="mb-1 block text-[11px] font-medium text-slate-700">
                                            Komoditas / Kebun Petani (opsional)
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="Misal: Petani Kentang Cikajang (Petak 3)"
                                            value={cropType}
                                            onChange={(e) =>
                                                setCropType(e.target.value)
                                            }
                                            className="min-h-[36px] w-full rounded border border-amber-300 bg-white px-2.5 py-1.5 text-xs focus:outline-none"
                                        />
                                    </div>

                                    <InputError message={errors.amount_paid} />

                                    <div className="flex items-center justify-between border-t border-amber-200 pt-2 text-xs font-semibold text-amber-900">
                                        <span>Sisa Piutang Tercatat:</span>
                                        <span className="font-mono text-sm font-bold text-rose-700">
                                            {formatRupiah(debtAmount)}
                                        </span>
                                    </div>
                                </div>
                            )}

                            <div>
                                <input
                                    type="text"
                                    placeholder="Catatan transaksi / komoditas (opsional)..."
                                    value={notes}
                                    onChange={(e) => setNotes(e.target.value)}
                                    className="min-h-[38px] w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs focus:border-emerald-600 focus:outline-none"
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={cart.length === 0 || isSubmitting}
                                className={`flex min-h-[44px] w-full touch-manipulation items-center justify-center gap-2 rounded-lg py-3 text-sm font-bold text-white shadow-xs transition-colors ${
                                    cart.length === 0 || isSubmitting
                                        ? 'cursor-not-allowed bg-slate-300'
                                        : 'bg-emerald-700 hover:bg-emerald-800 active:bg-emerald-900'
                                }`}
                            >
                                <Receipt className="h-4 w-4" />
                                <span>
                                    {isSubmitting
                                        ? 'Menyimpan Transaksi...'
                                        : 'Simpan & Terbitkan Bon Nota'}
                                </span>
                            </button>
                        </form>
                    </div>
                </div>
            </div>

            {/* Transaction History Modal */}
            {isHistoryOpen && (
                <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-xs sm:p-4">
                    <div className="flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
                        <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-5 py-3.5">
                            <div>
                                <h3 className="text-sm font-bold text-slate-900">
                                    Riwayat Transaksi Kasir Terakhir
                                </h3>
                                <p className="text-[11px] text-slate-500">
                                    Klik transaksi untuk membuka ulang atau
                                    mencetak nota
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsHistoryOpen(false)}
                                className="p-1 text-slate-400 hover:text-slate-600"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <div className="space-y-2.5 overflow-y-auto p-4 text-xs">
                            {recentTransactions.length === 0 ? (
                                <p className="py-8 text-center text-slate-400">
                                    Belum ada riwayat transaksi.
                                </p>
                            ) : (
                                recentTransactions.map((trx) => (
                                    <button
                                        key={trx.id}
                                        type="button"
                                        onClick={() => {
                                            setIsHistoryOpen(false);
                                            setActiveReceipt(trx);
                                        }}
                                        className="w-full rounded-lg border border-slate-200 p-3 text-left transition-colors hover:border-emerald-400 hover:bg-slate-50"
                                    >
                                        <div className="flex items-start justify-between gap-2">
                                            <div>
                                                <div className="font-mono font-bold text-slate-900">
                                                    {trx.invoiceNumber}
                                                </div>
                                                <div className="mt-0.5 font-medium text-slate-700">
                                                    {trx.customerName}
                                                </div>
                                                <div className="text-[11px] text-slate-500">
                                                    {trx.date}
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <div className="font-mono text-sm font-bold text-slate-900">
                                                    {formatRupiah(
                                                        trx.totalAmount,
                                                    )}
                                                </div>
                                                <span
                                                    className={`mt-1 inline-block rounded px-2 py-0.5 text-[10px] font-semibold ${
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
                                                          ? 'Transfer'
                                                          : 'Tunai'}
                                                </span>
                                            </div>
                                        </div>
                                        <div className="mt-2 truncate border-t border-slate-100 pt-1.5 text-[11px] text-slate-500">
                                            {trx.items
                                                .map(
                                                    (item) =>
                                                        `${item.productName} (${item.quantity})`,
                                                )
                                                .join(', ')}
                                        </div>
                                    </button>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Official Receipt Modal */}
            {activeReceipt && (
                <OfficialReceiptModal
                    transaction={activeReceipt}
                    onClose={closeReceipt}
                />
            )}
        </div>
    );
}
