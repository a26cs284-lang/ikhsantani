export type ProductCategory = string;

export type AdvisoryProblemType = string;

export type PaymentMethod = 'cash' | 'debt' | 'transfer';

export type DebtStatus = 'unpaid' | 'partial' | 'paid';

export type DebtPaymentMethod = 'cash' | 'transfer';

export type StoreInfo = {
    name: string;
    owner_name: string;
    phone: string;
    email: string | null;
    address: string;
    business_hours: string;
};

export type NavCounts = {
    lowStockCount: number;
    unpaidDebtCount: number;
};

export type PublicProduct = {
    id: number;
    sku: string;
    name: string;
    category: ProductCategory;
    unit: string;
    sellingPrice: number;
    stock: number;
    minStock: number;
    activeIngredient: string | null;
    targetPests: string | null;
    productInfoSource: string | null;
};

export type Product = PublicProduct & {
    costPrice: number | null;
    lastUpdated: string;
    isCostPriceEstimated: boolean;
};

export type TransactionItem = {
    id: number;
    productId: number | null;
    productSku: string;
    productName: string;
    category: ProductCategory;
    unit: string;
    unitPrice: number;
    costPrice: number | null;
    isCostPriceEstimated: boolean;
    quantity: number;
    subtotal: number;
};

export type Transaction = {
    id: number;
    invoiceNumber: string;
    date: string;
    customerName: string;
    customerPhone: string | null;
    customerVillage: string | null;
    totalAmount: number;
    paymentMethod: PaymentMethod;
    amountPaid: number;
    debtAmount: number;
    dueDate: string | null;
    notes: string | null;
    cashierName: string;
    items: TransactionItem[];
};

export type DebtPayment = {
    id: number;
    date: string;
    amount: number;
    paymentMethod: DebtPaymentMethod;
    note: string | null;
};

export type DebtRecord = {
    id: number;
    transactionId: number | null;
    invoiceNumber: string;
    date: string;
    customerName: string;
    customerPhone: string | null;
    customerVillage: string | null;
    cropType: string | null;
    totalAmount: number;
    paidAmount: number;
    remainingAmount: number;
    dueDate: string | null;
    status: DebtStatus;
    notes: string | null;
    payments: DebtPayment[];
};

export type CropAdvisory = {
    id: number;
    cropName: string;
    problemName: string;
    problemType: AdvisoryProblemType;
    symptoms: string;
    preventiveAdvice: string;
    sourceName: string | null;
    sourceUrl: string | null;
    recommendedProducts: Product[];
};
