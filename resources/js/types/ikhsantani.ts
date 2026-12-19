export type ProductCategory = string;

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
    activeIngredient: string[];
    targetPests: string[];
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

export type ChatbotProductRecommendation = PublicProduct & {
    reason: string;
};

export type ChatbotSource = {
    title: string;
    url: string | null;
};

export type ChatbotAnalysis = {
    detected_crop: string | null;
    detected_problem: string | null;
    problem_type: string | null;
};

export type ChatbotMode = 'mock' | 'fastapi';

export type ChatbotApiResponse = {
    status: 'success';
    mode: ChatbotMode;
    session_id: string;
    answer: string;
    analysis: ChatbotAnalysis;
    recommended_products: ChatbotProductRecommendation[];
    sources: ChatbotSource[];
    follow_up_questions: string[];
    needs_human_consultation: boolean;
};

export type ChatbotHistoryEntry = {
    role: 'user' | 'assistant';
    content: string;
};

export type ChatbotMessage = {
    id: string;
    role: 'user' | 'assistant';
    content: string;
    createdAt: string;
    mode?: ChatbotMode;
    analysis?: ChatbotAnalysis;
    recommendedProducts?: ChatbotProductRecommendation[];
    sources?: ChatbotSource[];
    followUpQuestions?: string[];
    needsHumanConsultation?: boolean;
    isError?: boolean;
};
