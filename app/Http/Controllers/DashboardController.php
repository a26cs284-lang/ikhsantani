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
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Carbon;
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
        $todaySummary = $this->summarizeDay($todayDate);
        $monthSummary = $this->summarizeMonth(now()->startOfMonth(), now()->endOfMonth());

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

        $topProducts = $this->topProductsWindow(now()->subDays(30));

        $earliestRaw = Transaction::query()->min('transaction_date');
        $latestRaw = Transaction::query()->max('transaction_date');

        $activitySnapshot = null;
        if (is_string($latestRaw) && $latestRaw !== '') {
            $latestCarbon = Carbon::parse($latestRaw);
            $earliestCarbon = is_string($earliestRaw) && $earliestRaw !== ''
                ? Carbon::parse($earliestRaw)
                : $latestCarbon->copy();

            $latestDate = $latestCarbon->toDateString();
            $latestWindowStart = $latestCarbon->copy()->subDays(30)->startOfDay();

            $activitySnapshot = [
                'earliestDate' => $earliestCarbon->toDateString(),
                'latestDate' => $latestDate,
                'latestMonthIso' => $latestCarbon->format('Y-m'),
                'latestTopWindowStart' => $latestWindowStart->toDateString(),
                'latestDay' => $this->summarizeDay($latestDate),
                'latestMonth' => $this->summarizeMonth(
                    $latestCarbon->copy()->startOfMonth(),
                    $latestCarbon->copy()->endOfMonth(),
                ),
                'latestTopProducts' => $this->topProductsWindow(
                    $latestWindowStart,
                    $latestCarbon->copy()->endOfDay(),
                ),
            ];
        }

        return Inertia::render('dashboard', [
            'stats' => [
                'totalStockValue' => $totalStockValue,
                'costedSellingValue' => $costedSellingValue,
                'totalSellingValue' => $totalSellingValue,
                'potentialProfit' => $potentialProfit,
                'productCount' => $products->count(),
                'productsWithCostCount' => $productsWithCostCount,
                'todayRevenue' => $todaySummary['revenue'],
                'todayTransactionsCount' => $todaySummary['transactionsCount'],
                'todayMoneyIn' => $todaySummary['moneyIn'],
                'todayCashIn' => $todaySummary['cashIn'],
                'todayTransferIn' => $todaySummary['transferIn'],
                'todayDebtCollected' => $todaySummary['debtCollected'],
                'todayDebtPaymentsCount' => $todaySummary['debtPaymentsCount'],
                'todayCreditCreated' => $todaySummary['creditCreated'],
                'monthRevenue' => $monthSummary['revenue'],
                'monthTransactionsCount' => $monthSummary['transactionsCount'],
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
            'activitySnapshot' => $activitySnapshot,
        ]);
    }

    /**
     * @return array{
     *     revenue: int,
     *     transactionsCount: int,
     *     moneyIn: int,
     *     cashIn: int,
     *     transferIn: int,
     *     debtCollected: int,
     *     debtPaymentsCount: int,
     *     creditCreated: int
     * }
     */
    private function summarizeDay(string $dateString): array
    {
        $transactions = Transaction::query()
            ->whereDate('transaction_date', $dateString)
            ->get(['total_amount', 'payment_method', 'amount_paid', 'debt_amount']);

        $revenue = 0;
        $directCash = 0;
        $directTransfer = 0;
        $creditCreated = 0;

        foreach ($transactions as $transaction) {
            $revenue += $transaction->total_amount;
            $netPaid = min($transaction->amount_paid, $transaction->total_amount);

            if ($transaction->payment_method === PaymentMethod::Cash) {
                $directCash += $netPaid;
            } elseif ($transaction->payment_method === PaymentMethod::Transfer) {
                $directTransfer += $netPaid;
            } elseif ($transaction->payment_method === PaymentMethod::Debt) {
                $creditCreated += $transaction->debt_amount;
            }
        }

        // DebtPayment already records both initial DP on Debt transactions and subsequent installments.
        $debtPayments = DebtPayment::query()
            ->whereDate('payment_date', $dateString)
            ->get(['amount', 'payment_method']);

        $debtCash = 0;
        $debtTransfer = 0;

        foreach ($debtPayments as $payment) {
            if ($payment->payment_method === DebtPaymentMethod::Cash) {
                $debtCash += $payment->amount;
            } elseif ($payment->payment_method === DebtPaymentMethod::Transfer) {
                $debtTransfer += $payment->amount;
            }
        }

        $cashIn = $directCash + $debtCash;
        $transferIn = $directTransfer + $debtTransfer;
        $debtCollected = $debtCash + $debtTransfer;

        return [
            'revenue' => $revenue,
            'transactionsCount' => $transactions->count(),
            'moneyIn' => $cashIn + $transferIn,
            'cashIn' => $cashIn,
            'transferIn' => $transferIn,
            'debtCollected' => $debtCollected,
            'debtPaymentsCount' => $debtPayments->count(),
            'creditCreated' => $creditCreated,
        ];
    }

    /**
     * @return array{revenue: int, transactionsCount: int}
     */
    private function summarizeMonth(CarbonInterface $monthStart, CarbonInterface $monthEnd): array
    {
        $summary = Transaction::query()
            ->whereBetween('transaction_date', [$monthStart, $monthEnd])
            ->selectRaw('COUNT(*) as tx_count, COALESCE(SUM(total_amount), 0) as tx_sum')
            ->first();

        return [
            'revenue' => (int) ($summary?->getAttribute('tx_sum') ?? 0),
            'transactionsCount' => (int) ($summary?->getAttribute('tx_count') ?? 0),
        ];
    }

    /**
     * @return array<int, array{productName: string, unit: string, totalQty: int, totalSales: int}>
     */
    private function topProductsWindow(CarbonInterface $from, ?CarbonInterface $to = null): array
    {
        return TransactionItem::query()
            ->whereHas('transaction', function (Builder $query) use ($from, $to): void {
                $query->where('transaction_date', '>=', $from);

                if ($to !== null) {
                    $query->where('transaction_date', '<=', $to);
                }
            })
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
    }
}
