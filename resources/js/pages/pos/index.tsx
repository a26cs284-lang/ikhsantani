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
import { toast } from 'sonner';
import InputError from '@/components/input-error';
import {
    GoldHairline,
    LuxuryPageHeader,
    ModalPortal,
    luxuryStyles,
} from '@/components/luxury-ui';
import { OfficialReceiptModal } from '@/components/official-receipt-modal';
import {
    addDaysIsoDate,
    formatArrayText,
    formatRupiah,
    matchesArrayKeyword,
} from '@/lib/format';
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

    useEffect(() => {
        const handleChatbotAddProduct = (event: Event) => {
            const customEvent = event as CustomEvent<{ productId?: number }>;
            const productId = customEvent.detail?.productId;
            if (typeof productId !== 'number') {
                return;
            }

            const found = products.find(
                (item) => item.id === productId && item.stock > 0,
            );
            if (!found) {
                toast.error('Produk tidak ditemukan atau stok sedang habis.');
                return;
            }

            setClientError(null);
            setCart((prev) => {
                const existing = prev.find(
                    (item) => item.product.id === found.id,
                );
                if (existing) {
                    if (existing.quantity >= found.stock) {
                        setClientError(
                            `Stok produk ${found.name} hanya tersedia ${found.stock} ${found.unit}.`,
                        );
                        return prev;
                    }
                    return prev.map((item) =>
                        item.product.id === found.id
                            ? { ...item, quantity: item.quantity + 1 }
                            : item,
                    );
                }

                return [...prev, { product: found, quantity: 1 }];
            });
            toast.success(`${found.name} ditambahkan ke keranjang kasir.`);
        };

        window.addEventListener(
            'tanipost:pos-add-product',
            handleChatbotAddProduct,
        );

        return () => {
            window.removeEventListener(
                'tanipost:pos-add-product',
                handleChatbotAddProduct,
            );
        };
    }, [products]);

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
                matchesArrayKeyword(product.activeIngredient, keyword);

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
                    activeReceipt !== null ? 'no-print space-y-5' : 'space-y-5'
                }
            >
                {/* Signature Luxury Header */}
                <LuxuryPageHeader
                    eyebrow="Kasir Penjualan & Bon Tempo"
                    title="Kasir Penjualan & Bon Petani"
                    description="Transaksi cepat dengan akurasi harga resmi dan dukungan pembayaran tunai, transfer, maupun tempo utang petani."
                    actions={
                        <button
                            type="button"
                            onClick={() => setIsHistoryOpen(true)}
                            className={`${luxuryStyles.heroGhostBtn} min-h-[40px] px-4 py-2 text-xs`}
                        >
                            <History className="h-3.5 w-3.5 text-[#E5C98E]" />
                            <span>
                                Riwayat Nota ({recentTransactions.length})
                            </span>
                        </button>
                    }
                />

                {/* Mobile/Tablet Segmented Switcher */}
                <div
                    className={`${luxuryStyles.pillGroup} flex w-full p-1 text-xs font-medium sm:w-auto lg:hidden`}
                >
                    <button
                        type="button"
                        onClick={() => setMobilePosTab('catalog')}
                        className={`flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-lg px-4 py-2 transition-all sm:flex-none ${
                            mobilePosTab === 'catalog'
                                ? luxuryStyles.pillActive
                                : luxuryStyles.pillInactive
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
                                ? luxuryStyles.pillActive
                                : luxuryStyles.pillInactive
                        }`}
                    >
                        <ShoppingCart className="h-4 w-4" />
                        <span>Keranjang</span>
                        {cartItemsCount > 0 && (
                            <span className="ml-1 rounded-full bg-[#C8A96A] px-1.5 py-0.5 font-mono text-[11px] font-bold text-[#0C1410]">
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
                        <div className={`${luxuryStyles.card} space-y-3 p-3.5`}>
                            <GoldHairline />

                            <div className="relative">
                                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#737B75] dark:text-[#9BA9A2]" />
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) =>
                                        setSearchQuery(e.target.value)
                                    }
                                    placeholder="Cari obat tanaman, SKU, atau bahan aktif..."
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
                                {categoryTabs.map((cat) => (
                                    <button
                                        key={cat}
                                        type="button"
                                        onClick={() => setSelectedCategory(cat)}
                                        className={`min-h-[38px] touch-manipulation rounded-xl px-3.5 py-1.5 font-medium whitespace-nowrap transition-all sm:min-h-[34px] ${
                                            selectedCategory === cat
                                                ? 'bg-[#0B1B15] font-semibold text-[#FAF7F0] shadow-xs dark:border dark:border-[#C8A96A]/35 dark:bg-[#C8A96A]/20 dark:text-[#E8D2A0]'
                                                : 'bg-[#F5F1E8] text-[#4E5752] hover:text-[#111815] dark:bg-white/[0.04] dark:text-[#9BA9A2] dark:hover:text-[#FAF7F0]'
                                        }`}
                                    >
                                        {cat}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-3 overscroll-contain sm:grid-cols-2 lg:max-h-[640px] lg:overflow-y-auto lg:pr-1">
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
                                        className={`flex min-h-[126px] touch-manipulation flex-col justify-between rounded-2xl border p-4 text-left transition-all ${
                                            isOutOfStock
                                                ? 'cursor-not-allowed border-[#E5DFD2]/60 bg-[#F2EDE2]/60 opacity-55 dark:border-white/5 dark:bg-white/[0.02]'
                                                : inCart
                                                  ? 'cursor-pointer border-[#C8A96A] bg-[#FAF7F1] shadow-[0_12px_30px_-14px_rgba(200,169,106,0.45)] ring-1 ring-[#C8A96A]/45 dark:border-[#C8A96A]/70 dark:bg-[#162720] dark:ring-[#C8A96A]/35'
                                                  : 'cursor-pointer border-[#E5DFD2] bg-white/95 shadow-2xs hover:-translate-y-0.5 hover:border-[#C8A96A]/65 dark:border-white/10 dark:bg-[#111715]/92 dark:hover:border-[#C8A96A]/45'
                                        }`}
                                    >
                                        <div className="w-full">
                                            <div className="mb-1.5 flex items-start justify-between gap-2">
                                                <span className="line-clamp-1 text-xs font-bold text-[#111815] sm:text-sm dark:text-[#FAF7F0]">
                                                    {product.name}
                                                </span>
                                                <span
                                                    className={`shrink-0 rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold ${
                                                        isOutOfStock
                                                            ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                                                            : product.stock <=
                                                                product.minStock
                                                              ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                                                              : 'bg-[#F2EDE2] text-[#4E5752] dark:bg-white/10 dark:text-[#B6C2BC]'
                                                    }`}
                                                >
                                                    Stok {product.stock}
                                                </span>
                                            </div>

                                            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#626A65] dark:text-[#9BA9A2]">
                                                <span>{product.category}</span>
                                                <span aria-hidden="true">
                                                    ·
                                                </span>
                                                <span>{product.unit}</span>
                                            </div>

                                            {product.activeIngredient.length >
                                                0 && (
                                                <p className="mt-1.5 line-clamp-1 text-[10px] font-medium text-[#0F3327] dark:text-emerald-300">
                                                    {formatArrayText(
                                                        product.activeIngredient,
                                                        ' · ',
                                                    )}
                                                </p>
                                            )}
                                        </div>

                                        <div className="mt-3 flex w-full items-center justify-between border-t border-[#EFEAE0] pt-2.5 dark:border-white/10">
                                            <span className="font-mono text-sm font-bold text-[#111815] tabular-nums dark:text-[#FAF7F0]">
                                                {formatRupiah(
                                                    product.sellingPrice,
                                                )}
                                            </span>

                                            {inCart ? (
                                                <span className="inline-flex items-center gap-1 rounded-lg bg-[#0B1B15] px-2.5 py-1 font-mono text-[11px] font-bold text-[#E8D2A0] dark:bg-[#C8A96A]/25">
                                                    <Check className="h-3 w-3" />
                                                    <span>
                                                        +{inCart.quantity} di
                                                        keranjang
                                                    </span>
                                                </span>
                                            ) : (
                                                <span className="rounded-lg border border-[#C8A96A]/35 bg-[#C8A96A]/10 px-2.5 py-1 text-[11px] font-semibold text-[#7A6234] dark:text-[#E5C98E]">
                                                    + Tambah
                                                </span>
                                            )}
                                        </div>
                                    </button>
                                );
                            })}
                        </div>

                        {cartItemsCount > 0 && mobilePosTab === 'catalog' && (
                            <div className="sticky bottom-[76px] z-30 animate-in pt-2 duration-150 fade-in slide-in-from-bottom-2 sm:bottom-4 lg:hidden">
                                <button
                                    type="button"
                                    onClick={() => setMobilePosTab('cart')}
                                    className={`${luxuryStyles.goldBtn} flex w-full items-center justify-between p-3.5 text-xs sm:text-sm`}
                                >
                                    <div className="flex items-center gap-2">
                                        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0B1B15] font-mono text-xs text-[#E8D2A0]">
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
                        } ${luxuryStyles.card} flex flex-col p-4 sm:p-5 lg:col-span-5`}
                    >
                        <GoldHairline />

                        <div className="flex items-center justify-between border-b border-[#EFEAE0] pb-3 dark:border-white/10">
                            <div className="flex items-center gap-2">
                                <div className="flex size-8 items-center justify-center rounded-lg border border-[#C8A96A]/30 bg-[#0B1B15] text-[#E8D2A0]">
                                    <ShoppingCart className="h-4 w-4" />
                                </div>
                                <div>
                                    <h2 className="text-sm font-bold text-[#111815] sm:text-base dark:text-[#FAF7F0]">
                                        Keranjang Transaksi
                                    </h2>
                                    {cartItemsCount > 0 && (
                                        <span className="font-mono text-[11px] font-medium text-[#626A65] dark:text-[#9BA9A2]">
                                            {cartItemsCount} item terpilih
                                        </span>
                                    )}
                                </div>
                            </div>
                            {cart.length > 0 && (
                                <button
                                    type="button"
                                    onClick={clearCart}
                                    className="rounded-lg px-2 py-1 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-500/10 dark:text-rose-400"
                                >
                                    Kosongkan
                                </button>
                            )}
                        </div>

                        <div className="scrollbar-sleek space-y-2 divide-y divide-[#EFEAE0] overscroll-contain lg:max-h-[280px] lg:overflow-y-auto lg:pr-1 dark:divide-white/10">
                            {cart.length === 0 ? (
                                <div className="py-10 text-center">
                                    <ShoppingCart className="mx-auto mb-2 h-8 w-8 text-[#C8A96A]/50" />
                                    <p className="text-xs font-semibold text-[#2A322E] dark:text-[#DFDBD0]">
                                        Keranjang masih kosong
                                    </p>
                                    <p className="mt-0.5 text-[11px] text-[#626A65] dark:text-[#9BA9A2]">
                                        Pilih obat atau pupuk dari katalog untuk
                                        memulai transaksi.
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setMobilePosTab('catalog')
                                        }
                                        className={`${luxuryStyles.secondaryBtn} mt-3 min-h-[38px] px-4 py-2 text-xs lg:hidden`}
                                    >
                                        Buka Katalog Produk
                                    </button>
                                </div>
                            ) : (
                                cart.map((item) => (
                                    <div
                                        key={item.product.id}
                                        className="flex flex-col gap-2.5 pt-3 pb-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-2 sm:pt-2.5 sm:pb-2"
                                    >
                                        <div className="flex min-w-0 items-start justify-between gap-2 sm:flex-1">
                                            <div className="min-w-0 flex-1">
                                                <div className="line-clamp-2 text-sm font-semibold text-[#111815] sm:truncate sm:text-xs dark:text-[#FAF7F0]">
                                                    {item.product.name}
                                                </div>
                                                <div className="mt-0.5 font-mono text-xs text-[#626A65] sm:text-[11px] dark:text-[#9BA9A2]">
                                                    {formatRupiah(
                                                        item.product
                                                            .sellingPrice,
                                                    )}{' '}
                                                    / {item.product.unit}
                                                </div>
                                            </div>

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    removeFromCart(
                                                        item.product.id,
                                                    )
                                                }
                                                className="flex h-9 w-9 shrink-0 touch-manipulation items-center justify-center rounded-lg text-[#969D98] hover:bg-rose-500/10 hover:text-rose-600 sm:hidden dark:hover:text-rose-400"
                                                title="Hapus"
                                                aria-label={`Hapus ${item.product.name}`}
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </button>
                                        </div>

                                        <div className="flex items-center justify-between gap-2 sm:shrink-0 sm:justify-end">
                                            <div className="flex shrink-0 items-center gap-1.5 sm:gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        updateQuantity(
                                                            item.product.id,
                                                            item.quantity - 1,
                                                        )
                                                    }
                                                    className="flex h-9 w-9 touch-manipulation items-center justify-center rounded-lg border border-[#E5DFD2] bg-[#F7F4EE] text-[#2A322E] transition-colors hover:border-[#C8A96A] sm:h-7 sm:w-7 dark:border-white/10 dark:bg-white/[0.06] dark:text-[#FAF7F0]"
                                                    title="Kurangi"
                                                    aria-label={`Kurangi jumlah ${item.product.name}`}
                                                >
                                                    <Minus className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                                                </button>
                                                <span className="w-8 text-center font-mono text-sm font-bold text-[#111815] sm:w-7 sm:text-xs dark:text-[#FAF7F0]">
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
                                                    className="flex h-9 w-9 touch-manipulation items-center justify-center rounded-lg border border-[#E5DFD2] bg-[#F7F4EE] text-[#2A322E] transition-colors hover:border-[#C8A96A] sm:h-7 sm:w-7 dark:border-white/10 dark:bg-white/[0.06] dark:text-[#FAF7F0]"
                                                    title="Tambah"
                                                    aria-label={`Tambah jumlah ${item.product.name}`}
                                                >
                                                    <Plus className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                                                </button>
                                            </div>

                                            <div className="min-w-[82px] shrink-0 text-right sm:min-w-[75px]">
                                                <div className="font-mono text-sm font-bold text-[#111815] tabular-nums sm:text-xs dark:text-[#FAF7F0]">
                                                    {formatRupiah(
                                                        item.product
                                                            .sellingPrice *
                                                            item.quantity,
                                                    )}
                                                </div>
                                            </div>

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    removeFromCart(
                                                        item.product.id,
                                                    )
                                                }
                                                className="hidden touch-manipulation rounded-md p-1.5 text-[#969D98] hover:bg-rose-500/10 hover:text-rose-600 sm:inline-flex dark:hover:text-rose-400"
                                                title="Hapus"
                                                aria-label={`Hapus ${item.product.name}`}
                                            >
                                                <Trash2 className="h-3.5 w-3.5" />
                                            </button>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>

                        <div className="rounded-xl border border-[#C8A96A]/30 bg-[#FAF7F1] p-3 dark:border-[#C8A96A]/25 dark:bg-white/[0.04]">
                            <div className="flex items-baseline justify-between">
                                <span className="text-xs font-semibold tracking-wider text-[#626A65] uppercase dark:text-[#9BA9A2]">
                                    Total Belanja
                                </span>
                                <span className="font-mono text-xl font-bold text-[#0F3327] tabular-nums dark:text-[#E8D2A0]">
                                    {formatRupiah(totalAmount)}
                                </span>
                            </div>
                        </div>

                        {(clientError || errors.items) && (
                            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-700 dark:text-rose-300">
                                {clientError ?? errors.items}
                            </div>
                        )}

                        <form
                            onSubmit={handleCheckout}
                            className="space-y-3 pt-1 text-xs"
                        >
                            <div>
                                <label className="mb-1 flex items-center gap-1 font-medium text-[#2A322E] dark:text-[#DFDBD0]">
                                    <User className="h-3.5 w-3.5 text-[#7A6234] dark:text-[#E5C98E]" />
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
                                    className={`${luxuryStyles.input} min-h-[42px] px-3 py-2 text-base font-semibold sm:min-h-[38px] sm:text-xs`}
                                />
                                <InputError
                                    className="mt-1"
                                    message={errors.customer_name}
                                />
                            </div>

                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1 flex items-center gap-1 font-medium text-[#2A322E] dark:text-[#DFDBD0]">
                                        <MapPin className="h-3.5 w-3.5 text-[#7A6234] dark:text-[#E5C98E]" />
                                        <span>Dusun / Desa</span>
                                    </label>
                                    <select
                                        value={customerVillage}
                                        onChange={(e) =>
                                            setCustomerVillage(e.target.value)
                                        }
                                        className={`${luxuryStyles.input} min-h-[42px] px-2.5 py-2 text-base sm:min-h-[38px] sm:text-xs`}
                                    >
                                        {VILLAGE_PRESETS.map((v) => (
                                            <option
                                                key={v}
                                                value={v}
                                                className="dark:bg-[#111715]"
                                            >
                                                {v}
                                            </option>
                                        ))}
                                        <option
                                            value="__custom__"
                                            className="dark:bg-[#111715]"
                                        >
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
                                            className={`${luxuryStyles.input} mt-1.5 min-h-[40px] px-2.5 py-1.5 text-base sm:min-h-[36px] sm:text-xs`}
                                        />
                                    )}
                                </div>

                                <div>
                                    <label className="mb-1 block font-medium text-[#2A322E] dark:text-[#DFDBD0]">
                                        No. WhatsApp Petani
                                    </label>
                                    <input
                                        type="tel"
                                        inputMode="tel"
                                        placeholder="08xxxxxxxxxx"
                                        value={customerPhone}
                                        onChange={(e) =>
                                            setCustomerPhone(e.target.value)
                                        }
                                        className={`${luxuryStyles.input} min-h-[42px] px-3 py-2 font-mono text-base sm:min-h-[38px] sm:text-xs`}
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="mb-1 block font-medium text-[#2A322E] dark:text-[#DFDBD0]">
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
                                        className={`flex min-h-[44px] touch-manipulation flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2 text-[11px] font-semibold transition-all sm:min-h-[40px] sm:flex-row sm:gap-1.5 sm:text-xs ${
                                            paymentMethod === 'cash'
                                                ? 'border-[#0F3327] bg-[#0B1B15] text-[#FAF7F0] shadow-xs dark:border-[#C8A96A]/45 dark:bg-[#C8A96A]/20 dark:text-[#E8D2A0]'
                                                : 'border-[#E5DFD2] bg-[#FCFBF8] text-[#4E5752] hover:border-[#C8A96A]/50 dark:border-white/10 dark:bg-white/[0.04] dark:text-[#9BA9A2]'
                                        }`}
                                    >
                                        <Banknote className="h-3.5 w-3.5 shrink-0" />
                                        <span>Tunai</span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => {
                                            setPaymentMethod('transfer');
                                            setAmountPaid(totalAmount);
                                            setClientError(null);
                                        }}
                                        className={`flex min-h-[44px] touch-manipulation flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2 text-[11px] font-semibold transition-all sm:min-h-[40px] sm:flex-row sm:gap-1.5 sm:text-xs ${
                                            paymentMethod === 'transfer'
                                                ? 'border-[#0F3327] bg-[#0B1B15] text-[#FAF7F0] shadow-xs dark:border-[#C8A96A]/45 dark:bg-[#C8A96A]/20 dark:text-[#E8D2A0]'
                                                : 'border-[#E5DFD2] bg-[#FCFBF8] text-[#4E5752] hover:border-[#C8A96A]/50 dark:border-white/10 dark:bg-white/[0.04] dark:text-[#9BA9A2]'
                                        }`}
                                    >
                                        <Landmark className="h-3.5 w-3.5 shrink-0" />
                                        <span>Transfer</span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => {
                                            setPaymentMethod('debt');
                                            setAmountPaid(0);
                                            setClientError(null);
                                        }}
                                        className={`flex min-h-[44px] touch-manipulation flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2 text-[11px] font-semibold whitespace-nowrap transition-all sm:min-h-[40px] sm:flex-row sm:gap-1.5 sm:text-xs ${
                                            paymentMethod === 'debt'
                                                ? 'border-amber-600 bg-amber-600 text-white shadow-xs'
                                                : 'border-[#E5DFD2] bg-[#FCFBF8] text-[#4E5752] hover:border-amber-500/40 dark:border-white/10 dark:bg-white/[0.04] dark:text-[#9BA9A2]'
                                        }`}
                                    >
                                        <CreditCard className="h-3.5 w-3.5 shrink-0" />
                                        <span>Tempo (Bon)</span>
                                    </button>
                                </div>
                            </div>

                            {paymentMethod === 'cash' && (
                                <div
                                    className={`${luxuryStyles.subCard} space-y-2.5 p-3.5`}
                                >
                                    <div className="flex items-center justify-between">
                                        <label className="font-medium text-[#2A322E] dark:text-[#DFDBD0]">
                                            Uang Tunai Diterima (Rp)
                                        </label>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setAmountPaid(totalAmount)
                                            }
                                            className="min-h-[32px] touch-manipulation rounded px-2 py-1 text-[11px] font-semibold text-[#0F3327] hover:underline sm:min-h-0 sm:py-0.5 dark:text-[#E5C98E]"
                                        >
                                            Uang Pas
                                        </button>
                                    </div>
                                    <input
                                        type="number"
                                        inputMode="numeric"
                                        min="0"
                                        value={amountPaid || ''}
                                        onChange={(e) =>
                                            setAmountPaid(
                                                Number(e.target.value),
                                            )
                                        }
                                        placeholder="Masukkan nominal uang"
                                        className={`${luxuryStyles.input} min-h-[42px] px-3 py-2 font-mono text-base font-bold sm:min-h-[40px] sm:text-sm`}
                                    />
                                    <InputError message={errors.amount_paid} />

                                    <div className="no-scrollbar flex gap-1.5 overflow-x-auto pt-0.5">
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
                                                className={`${luxuryStyles.secondaryBtn} min-h-[38px] touch-manipulation px-3 py-1.5 font-mono text-[11px] whitespace-nowrap sm:min-h-[34px] sm:px-2.5 sm:py-1`}
                                            >
                                                {nom >= 1000000
                                                    ? `${nom / 1000000} Jt`
                                                    : `${nom / 1000} Rb`}
                                            </button>
                                        ))}
                                    </div>

                                    <div className="flex items-center justify-between border-t border-[#E5DFD2] pt-2 text-xs font-semibold dark:border-white/10">
                                        <span className="text-[#626A65] dark:text-[#9BA9A2]">
                                            Kembalian:
                                        </span>
                                        <span
                                            className={`font-mono ${
                                                changeAmount > 0
                                                    ? 'text-sm font-bold text-emerald-700 dark:text-emerald-300'
                                                    : 'text-[#111815] dark:text-[#FAF7F0]'
                                            }`}
                                        >
                                            {formatRupiah(changeAmount)}
                                        </span>
                                    </div>
                                </div>
                            )}

                            {paymentMethod === 'transfer' && (
                                <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-700/20 bg-emerald-500/10 p-3 text-xs dark:border-emerald-400/25 dark:bg-emerald-400/10">
                                    <span className="font-medium text-[#0F3327] dark:text-emerald-200">
                                        Nominal Transfer / QRIS Lunas:
                                    </span>
                                    <span className="shrink-0 font-mono text-sm font-bold text-[#0F3327] dark:text-emerald-300">
                                        {formatRupiah(totalAmount)}
                                    </span>
                                </div>
                            )}

                            {paymentMethod === 'debt' && (
                                <div className="space-y-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 dark:border-amber-400/25 dark:bg-amber-400/10">
                                    <div className="flex items-center gap-1.5 font-semibold text-amber-900 dark:text-amber-200">
                                        <AlertTriangle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-300" />
                                        <span>Pencatatan Bon Tempo Petani</span>
                                    </div>

                                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                        <div>
                                            <label className="mb-1 block text-[11px] font-medium text-[#2A322E] dark:text-[#DFDBD0]">
                                                Uang Muka / DP (Rp)
                                            </label>
                                            <input
                                                type="number"
                                                inputMode="numeric"
                                                min="0"
                                                value={amountPaid}
                                                onChange={(e) =>
                                                    setAmountPaid(
                                                        Number(e.target.value),
                                                    )
                                                }
                                                className={`${luxuryStyles.input} min-h-[42px] px-2.5 py-2 font-mono text-base sm:min-h-[38px] sm:text-xs`}
                                            />
                                        </div>

                                        <div>
                                            <label className="mb-1 block text-[11px] font-medium text-[#2A322E] dark:text-[#DFDBD0]">
                                                Jatuh Tempo Panen
                                            </label>
                                            <input
                                                type="date"
                                                value={dueDate}
                                                onChange={(e) =>
                                                    setDueDate(e.target.value)
                                                }
                                                className={`${luxuryStyles.input} min-h-[42px] px-2.5 py-2 text-base sm:min-h-[38px] sm:text-xs`}
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <label className="mb-1 block text-[11px] font-medium text-[#2A322E] dark:text-[#DFDBD0]">
                                            Komoditas / Kebun Petani (opsional)
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="Misal: Petani Kentang Cikajang (Petak 3)"
                                            value={cropType}
                                            onChange={(e) =>
                                                setCropType(e.target.value)
                                            }
                                            className={`${luxuryStyles.input} min-h-[40px] px-2.5 py-1.5 text-base sm:min-h-[36px] sm:text-xs`}
                                        />
                                    </div>

                                    <InputError message={errors.amount_paid} />

                                    <div className="flex items-center justify-between border-t border-amber-500/25 pt-2 text-xs font-semibold text-amber-900 dark:text-amber-200">
                                        <span>Sisa Piutang Tercatat:</span>
                                        <span className="font-mono text-sm font-bold text-rose-700 dark:text-rose-300">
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
                                    className={`${luxuryStyles.input} min-h-[42px] px-3 py-2 text-base sm:min-h-[38px] sm:text-xs`}
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={cart.length === 0 || isSubmitting}
                                className={`${luxuryStyles.primaryBtn} min-h-[44px] w-full py-3 text-sm`}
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
                <ModalPortal>
                    <div className={`no-print ${luxuryStyles.modalBackdrop}`}>
                        <div
                            className={`${luxuryStyles.modalCard} flex max-h-[calc(100dvh-1.5rem)] w-full max-w-lg flex-col sm:max-h-[88dvh]`}
                        >
                            <GoldHairline />

                            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#EFEAE0] px-4 py-3.5 sm:px-5 dark:border-white/10">
                                <div className="min-w-0">
                                    <h3 className="text-sm font-bold text-[#111815] dark:text-[#FAF7F0]">
                                        Riwayat Transaksi Kasir Terakhir
                                    </h3>
                                    <p className="text-[11px] text-[#626A65] dark:text-[#9BA9A2]">
                                        Klik transaksi untuk membuka ulang atau
                                        mencetak nota
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setIsHistoryOpen(false)}
                                    aria-label="Tutup riwayat nota"
                                    className="flex h-9 w-9 shrink-0 touch-manipulation items-center justify-center rounded-lg text-[#737B75] hover:bg-black/5 hover:text-[#111815] dark:text-[#9BA9A2] dark:hover:bg-white/10 dark:hover:text-white"
                                >
                                    <X className="h-5 w-5" />
                                </button>
                            </div>

                            <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto overscroll-contain p-4 text-xs">
                                {recentTransactions.length === 0 ? (
                                    <p className="py-8 text-center text-[#626A65] dark:text-[#9BA9A2]">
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
                                            className={`${luxuryStyles.subCard} w-full p-3.5 text-left hover:border-[#C8A96A]/60 hover:bg-white dark:hover:bg-white/[0.06]`}
                                        >
                                            <div className="flex items-start justify-between gap-2">
                                                <div>
                                                    <div className="font-mono font-bold text-[#111815] dark:text-[#FAF7F0]">
                                                        {trx.invoiceNumber}
                                                    </div>
                                                    <div className="mt-0.5 font-medium text-[#2A322E] dark:text-[#DFDBD0]">
                                                        {trx.customerName}
                                                    </div>
                                                    <div className="text-[11px] text-[#626A65] dark:text-[#9BA9A2]">
                                                        {trx.date}
                                                    </div>
                                                </div>
                                                <div className="text-right">
                                                    <div className="font-mono text-sm font-bold text-[#111815] dark:text-[#FAF7F0]">
                                                        {formatRupiah(
                                                            trx.totalAmount,
                                                        )}
                                                    </div>
                                                    <span
                                                        className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                                            trx.paymentMethod ===
                                                            'debt'
                                                                ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                                                                : 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300'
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
                                            <div className="mt-2 truncate border-t border-[#EFEAE0] pt-1.5 text-[11px] text-[#626A65] dark:border-white/10 dark:text-[#9BA9A2]">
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
                </ModalPortal>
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
