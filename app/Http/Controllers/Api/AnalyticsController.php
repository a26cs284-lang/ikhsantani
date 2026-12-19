<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Debt;
use App\Models\DebtPayment;
use App\Models\Product;
use App\Models\StoreSetting;
use App\Models\Transaction;
use App\Models\TransactionItem;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

class AnalyticsController extends Controller
{
    /**
     * Return a read-only analytics snapshot for the external Streamlit dashboard.
     */
    public function snapshot(Request $request): JsonResponse
    {
        /** @var array{from?: string|null, to?: string|null} $validated */
        $validated = $request->validate([
            'from' => ['nullable', 'date_format:Y-m-d'],
            'to' => ['nullable', 'date_format:Y-m-d', 'after_or_equal:from'],
        ]);

        $fromDate = $validated['from'] ?? null;
        $toDate = $validated['to'] ?? null;

        $products = Product::query()
            ->orderBy('id')
            ->get()
            ->map(fn (Product $product): array => [
                'id' => $product->id,
                'sku' => $product->sku,
                'name' => $product->name,
                'category' => $product->category,
                'unit' => $product->unit,
                'cost_price' => $product->cost_price,
                'selling_price' => $product->selling_price,
                'stock' => $product->stock,
                'min_stock' => $product->min_stock,
                'is_cost_price_estimated' => $product->is_cost_price_estimated,
                'active_ingredient' => $product->active_ingredient ?? [],
                'target_pests' => $product->target_pests ?? [],
                'last_updated_at' => $product->last_updated_at?->toDateString(),
            ])
            ->values()
            ->all();

        $txQuery = Transaction::query()
            ->orderBy('transaction_date')
            ->orderBy('id');

        if ($fromDate !== null) {
            $txQuery->where('transaction_date', '>=', Carbon::parse($fromDate)->startOfDay());
        }
        if ($toDate !== null) {
            $txQuery->where('transaction_date', '<=', Carbon::parse($toDate)->endOfDay());
        }

        $transactionModels = $txQuery->get();
        $transactionIds = $transactionModels->pluck('id')->all();

        $transactions = $transactionModels
            ->map(fn (Transaction $transaction): array => [
                'id' => $transaction->id,
                'invoice_number' => $transaction->invoice_number,
                'transaction_date' => $transaction->transaction_date->format('Y-m-d H:i:s'),
                'customer_name' => $transaction->customer_name,
                'customer_village' => $transaction->customer_village,
                'total_amount' => $transaction->total_amount,
                'payment_method' => $transaction->payment_method->value,
                'amount_paid' => $transaction->amount_paid,
                'debt_amount' => $transaction->debt_amount,
                'due_date' => $transaction->due_date?->toDateString(),
            ])
            ->values()
            ->all();

        $itemsQuery = TransactionItem::query()->orderBy('id');
        if ($fromDate !== null || $toDate !== null) {
            $itemsQuery->whereIn('transaction_id', $transactionIds === [] ? [-1] : $transactionIds);
        }

        $transactionItems = $itemsQuery
            ->get()
            ->map(fn (TransactionItem $item): array => [
                'id' => $item->id,
                'transaction_id' => $item->transaction_id,
                'product_id' => $item->product_id,
                'product_sku' => $item->product_sku,
                'product_name' => $item->product_name,
                'category' => $item->category,
                'unit' => $item->unit,
                'unit_price' => $item->unit_price,
                'cost_price' => $item->cost_price,
                'is_cost_price_estimated' => $item->is_cost_price_estimated,
                'quantity' => $item->quantity,
                'subtotal' => $item->subtotal,
            ])
            ->values()
            ->all();

        $debtsQuery = Debt::query()->orderBy('id');
        if ($fromDate !== null) {
            $debtsQuery->where('debt_date', '>=', $fromDate);
        }
        if ($toDate !== null) {
            $debtsQuery->where('debt_date', '<=', $toDate);
        }

        $debtModels = $debtsQuery->get();
        $debtIds = $debtModels->pluck('id')->all();

        $debts = $debtModels
            ->map(fn (Debt $debt): array => [
                'id' => $debt->id,
                'transaction_id' => $debt->transaction_id,
                'invoice_number' => $debt->invoice_number,
                'debt_date' => $debt->debt_date->toDateString(),
                'customer_name' => $debt->customer_name,
                'customer_village' => $debt->customer_village,
                'crop_type' => $debt->crop_type,
                'total_amount' => $debt->total_amount,
                'paid_amount' => $debt->paid_amount,
                'remaining_amount' => $debt->remaining_amount,
                'due_date' => $debt->due_date?->toDateString(),
                'status' => $debt->status->value,
            ])
            ->values()
            ->all();

        $paymentsQuery = DebtPayment::query()->orderBy('id');
        if ($fromDate !== null || $toDate !== null) {
            $paymentsQuery->whereIn('debt_id', $debtIds === [] ? [-1] : $debtIds);
        }

        $debtPayments = $paymentsQuery
            ->get()
            ->map(fn (DebtPayment $payment): array => [
                'id' => $payment->id,
                'debt_id' => $payment->debt_id,
                'payment_date' => $payment->payment_date->toDateString(),
                'amount' => $payment->amount,
                'payment_method' => $payment->payment_method->value,
                'note' => $payment->note,
            ])
            ->values()
            ->all();

        $storeName = StoreSetting::query()->value('name');

        return response()->json([
            'meta' => [
                'generated_at' => now()->toIso8601String(),
                'store_name' => is_string($storeName) && $storeName !== '' ? $storeName : 'IkhsanTani',
                'filters' => [
                    'from' => $fromDate,
                    'to' => $toDate,
                ],
                'counts' => [
                    'products' => count($products),
                    'transactions' => count($transactions),
                    'transaction_items' => count($transactionItems),
                    'debts' => count($debts),
                    'debt_payments' => count($debtPayments),
                ],
            ],
            'products' => $products,
            'transactions' => $transactions,
            'transaction_items' => $transactionItems,
            'debts' => $debts,
            'debt_payments' => $debtPayments,
        ]);
    }
}
