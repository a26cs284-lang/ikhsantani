<?php

namespace App\Http\Controllers;

use App\Enums\DebtPaymentMethod;
use App\Enums\DebtStatus;
use App\Enums\PaymentMethod;
use App\Models\Debt;
use App\Models\DebtPayment;
use App\Models\Product;
use App\Models\Transaction;
use App\Models\TransactionItem;
use App\Support\StorePresenter;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(): Response
    {
        $products = Product::query()->orderBy('stock')->orderBy('name')->get();

        $totalStockValue = 0;
        $costedSellingValue = 0;
        $totalSellingValue = 0;
        $potentialProfit = 0;
        $productsWithCostCount = 0;
        $outOfStockCount = 0;
        $lowStockList = [];
        $categoryTotals = [];

        foreach ($products as $product) {
            $itemSellingValue = $product->stock * $product->selling_price;
            $totalSellingValue += $itemSellingValue;

            if ($product->cost_price !== null) {
                $productsWithCostCount++;
                $totalStockValue += $product->stock * $product->cost_price;
                $costedSellingValue += $itemSellingValue;
                $potentialProfit += $product->stock * ($product->selling_price - $product->cost_price);
            }

            if ($product->stock === 0) {
                $outOfStockCount++;
            }

            if ($product->isLowStock()) {
                $lowStockList[] = StorePresenter::adminProduct($product);
            }

            $categoryName = $product->category;
            if (! isset($categoryTotals[$categoryName])) {
                $categoryTotals[$categoryName] = [
                    'category' => $categoryName,
                    'count' => 0,
                    'totalUnits' => 0,
                ];
            }
            $categoryTotals[$categoryName]['count']++;
            $categoryTotals[$categoryName]['totalUnits'] += $product->stock;
        }

        $todayDate = now()->toDateString();
        $monthStart = now()->startOfMonth();

        $todayTransactions = Transaction::query()
            ->whereDate('transaction_date', $todayDate)
            ->get(['total_amount', 'payment_method', 'amount_paid', 'debt_amount']);

        $todayRevenue = 0;
        $todayDirectCash = 0;
        $todayDirectTransfer = 0;
        $todayCreditCreated = 0;

        foreach ($todayTransactions as $transaction) {
            $todayRevenue += $transaction->total_amount;
            $netPaid = min($transaction->amount_paid, $transaction->total_amount);

            if ($transaction->payment_method === PaymentMethod::Cash) {
                $todayDirectCash += $netPaid;
            } elseif ($transaction->payment_method === PaymentMethod::Transfer) {
                $todayDirectTransfer += $netPaid;
            } elseif ($transaction->payment_method === PaymentMethod::Debt) {
                $todayCreditCreated += $transaction->debt_amount;
            }
        }

        // DebtPayment already records both initial DP on Debt transactions and subsequent installments.
        $todayDebtPayments = DebtPayment::query()
            ->whereDate('payment_date', $todayDate)
            ->get(['amount', 'payment_method']);

        $todayDebtCash = 0;
        $todayDebtTransfer = 0;

        foreach ($todayDebtPayments as $payment) {
            if ($payment->payment_method === DebtPaymentMethod::Cash) {
                $todayDebtCash += $payment->amount;
            } elseif ($payment->payment_method === DebtPaymentMethod::Transfer) {
                $todayDebtTransfer += $payment->amount;
            }
        }

        $todayCashIn = $todayDirectCash + $todayDebtCash;
        $todayTransferIn = $todayDirectTransfer + $todayDebtTransfer;
        $todayDebtCollected = $todayDebtCash + $todayDebtTransfer;
        $todayMoneyIn = $todayCashIn + $todayTransferIn;

        $monthSummary = Transaction::query()
            ->where('transaction_date', '>=', $monthStart)
            ->selectRaw('COUNT(*) as tx_count, COALESCE(SUM(total_amount), 0) as tx_sum')
            ->first();

        $monthTransactionsCount = (int) ($monthSummary?->getAttribute('tx_count') ?? 0);
        $monthRevenue = (int) ($monthSummary?->getAttribute('tx_sum') ?? 0);

        $recentTransactions = Transaction::query()
            ->with('items')
            ->latest('transaction_date')
            ->latest('id')
            ->limit(4)
            ->get()
            ->map(fn (Transaction $transaction): array => StorePresenter::transaction($transaction))
            ->values()
            ->all();

        $activeDebts = Debt::query()
            ->with('payments')
            ->where('status', '!=', DebtStatus::Paid)
            ->orderByRaw('CASE WHEN due_date IS NULL THEN 1 ELSE 0 END')
            ->orderBy('due_date')
            ->get();

        $totalRemainingDebt = 0;
        $overdueDebtsCount = 0;
        $overdueRemainingDebt = 0;

        foreach ($activeDebts as $debt) {
            $totalRemainingDebt += $debt->remaining_amount;

            if ($debt->due_date !== null && $debt->due_date->toDateString() < $todayDate) {
                $overdueDebtsCount++;
                $overdueRemainingDebt += $debt->remaining_amount;
            }
        }

        $upcomingDebts = $activeDebts
            ->take(4)
            ->map(fn (Debt $debt): array => StorePresenter::debt($debt))
            ->values()
            ->all();

        $topProducts = TransactionItem::query()
            ->whereHas('transaction', fn ($query) => $query->where('transaction_date', '>=', now()->subDays(30)))
            ->selectRaw('product_name, unit, SUM(quantity) as total_qty, SUM(subtotal) as total_sales')
            ->groupBy('product_name', 'unit')
            ->orderByDesc('total_qty')
            ->orderByDesc('total_sales')
            ->limit(5)
            ->get()
            ->map(fn ($item): array => [
                'productName' => (string) $item->getAttribute('product_name'),
                'unit' => (string) $item->getAttribute('unit'),
                'totalQty' => (int) $item->getAttribute('total_qty'),
                'totalSales' => (int) $item->getAttribute('total_sales'),
            ])
            ->values()
            ->all();

        return Inertia::render('dashboard', [
            'stats' => [
                'totalStockValue' => $totalStockValue,
                'costedSellingValue' => $costedSellingValue,
                'totalSellingValue' => $totalSellingValue,
                'potentialProfit' => $potentialProfit,
                'productCount' => $products->count(),
                'productsWithCostCount' => $productsWithCostCount,
                'todayRevenue' => $todayRevenue,
                'todayTransactionsCount' => $todayTransactions->count(),
                'todayMoneyIn' => $todayMoneyIn,
                'todayCashIn' => $todayCashIn,
                'todayTransferIn' => $todayTransferIn,
                'todayDebtCollected' => $todayDebtCollected,
                'todayDebtPaymentsCount' => $todayDebtPayments->count(),
                'todayCreditCreated' => $todayCreditCreated,
                'monthRevenue' => $monthRevenue,
                'monthTransactionsCount' => $monthTransactionsCount,
                'lowStockCount' => count($lowStockList),
                'outOfStockCount' => $outOfStockCount,
                'activeDebtsCount' => $activeDebts->count(),
                'totalRemainingDebt' => $totalRemainingDebt,
                'overdueDebtsCount' => $overdueDebtsCount,
                'overdueRemainingDebt' => $overdueRemainingDebt,
            ],
            'lowStockProducts' => $lowStockList,
            'categoryBreakdown' => array_values($categoryTotals),
            'topProducts' => $topProducts,
            'recentTransactions' => $recentTransactions,
            'upcomingDebts' => $upcomingDebts,
        ]);
    }
}
