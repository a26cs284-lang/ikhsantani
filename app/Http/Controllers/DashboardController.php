<?php

namespace App\Http\Controllers;

use App\Enums\DebtStatus;
use App\Models\Debt;
use App\Models\Product;
use App\Models\Transaction;
use App\Support\StorePresenter;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(): Response
    {
        $products = Product::query()->orderBy('stock')->orderBy('name')->get();

        $totalStockValue = 0;
        $totalSellingValue = 0;
        $potentialProfit = 0;
        $outOfStockCount = 0;
        $lowStockList = [];
        $categoryTotals = [];

        foreach ($products as $product) {
            $totalSellingValue += $product->stock * $product->selling_price;

            if ($product->cost_price !== null) {
                $totalStockValue += $product->stock * $product->cost_price;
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

        $todayTransactions = Transaction::query()
            ->whereDate('transaction_date', now()->toDateString())
            ->get(['total_amount']);

        $recentTransactions = Transaction::query()
            ->with('items')
            ->latest('transaction_date')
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

        $totalRemainingDebt = $activeDebts->sum('remaining_amount');

        $upcomingDebts = $activeDebts
            ->take(3)
            ->map(fn (Debt $debt): array => StorePresenter::debt($debt))
            ->values()
            ->all();

        return Inertia::render('dashboard', [
            'stats' => [
                'totalStockValue' => $totalStockValue,
                'totalSellingValue' => $totalSellingValue,
                'potentialProfit' => $potentialProfit,
                'productCount' => $products->count(),
                'todayRevenue' => (int) $todayTransactions->sum('total_amount'),
                'todayTransactionsCount' => $todayTransactions->count(),
                'lowStockCount' => count($lowStockList),
                'outOfStockCount' => $outOfStockCount,
                'activeDebtsCount' => $activeDebts->count(),
                'totalRemainingDebt' => (int) $totalRemainingDebt,
            ],
            'lowStockProducts' => array_slice($lowStockList, 0, 5),
            'categoryBreakdown' => array_values($categoryTotals),
            'recentTransactions' => $recentTransactions,
            'upcomingDebts' => $upcomingDebts,
        ]);
    }
}
