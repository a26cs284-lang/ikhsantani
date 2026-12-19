<?php

namespace App\Support;

use App\Enums\ProductCategory;
use App\Models\CropAdvisory;
use App\Models\Debt;
use App\Models\DebtPayment;
use App\Models\Product;
use App\Models\Transaction;
use App\Models\TransactionItem;

class StorePresenter
{
    /**
     * @return array<int, string>
     */
    public static function productCategories(): array
    {
        $dbCategories = Product::query()
            ->select('category')
            ->distinct()
            ->orderBy('category')
            ->pluck('category')
            ->filter(fn (mixed $value): bool => is_string($value) && trim($value) !== '')
            ->values()
            ->all();

        $presets = array_map(
            fn (ProductCategory $category): string => $category->value,
            ProductCategory::cases(),
        );

        $allCategories = array_values(array_unique([...$presets, ...$dbCategories]));
        $trailing = ['Lainnya', 'Belum Dikategorikan'];

        $primary = array_values(array_filter(
            $allCategories,
            static fn (string $category): bool => ! in_array($category, $trailing, true),
        ));
        $ending = array_values(array_filter(
            $trailing,
            static fn (string $category): bool => in_array($category, $allCategories, true),
        ));

        return [...$primary, ...$ending];
    }

    /**
     * @return array<string, mixed>
     */
    public static function publicProduct(Product $product): array
    {
        return [
            'id' => $product->id,
            'sku' => $product->sku,
            'name' => $product->name,
            'category' => $product->category,
            'unit' => $product->unit,
            'sellingPrice' => $product->selling_price,
            'stock' => $product->stock,
            'minStock' => $product->min_stock,
            'activeIngredient' => $product->active_ingredient ?? [],
            'targetPests' => $product->target_pests ?? [],
            'productInfoSource' => $product->product_info_source,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public static function adminProduct(Product $product): array
    {
        return [
            ...self::publicProduct($product),
            'costPrice' => $product->cost_price,
            'lastUpdated' => $product->last_updated_at?->toDateString()
                ?? $product->updated_at?->toDateString()
                ?? now()->toDateString(),
            'isCostPriceEstimated' => $product->is_cost_price_estimated,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public static function transaction(Transaction $transaction): array
    {
        return [
            'id' => $transaction->id,
            'invoiceNumber' => $transaction->invoice_number,
            'date' => $transaction->transaction_date->format('Y-m-d H:i'),
            'customerName' => $transaction->customer_name,
            'customerPhone' => $transaction->customer_phone,
            'customerVillage' => $transaction->customer_village,
            'totalAmount' => $transaction->total_amount,
            'paymentMethod' => $transaction->payment_method->value,
            'amountPaid' => $transaction->amount_paid,
            'debtAmount' => $transaction->debt_amount,
            'dueDate' => $transaction->due_date?->toDateString(),
            'notes' => $transaction->notes,
            'cashierName' => $transaction->cashier_name,
            'items' => $transaction->items
                ->map(fn (TransactionItem $item): array => [
                    'id' => $item->id,
                    'productId' => $item->product_id,
                    'productSku' => $item->product_sku,
                    'productName' => $item->product_name,
                    'category' => $item->category,
                    'unit' => $item->unit,
                    'unitPrice' => $item->unit_price,
                    'costPrice' => $item->cost_price,
                    'isCostPriceEstimated' => $item->is_cost_price_estimated,
                    'quantity' => $item->quantity,
                    'subtotal' => $item->subtotal,
                ])
                ->values()
                ->all(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public static function debt(Debt $debt): array
    {
        return [
            'id' => $debt->id,
            'transactionId' => $debt->transaction_id,
            'invoiceNumber' => $debt->invoice_number,
            'date' => $debt->debt_date->toDateString(),
            'customerName' => $debt->customer_name,
            'customerPhone' => $debt->customer_phone,
            'customerVillage' => $debt->customer_village,
            'cropType' => $debt->crop_type,
            'totalAmount' => $debt->total_amount,
            'paidAmount' => $debt->paid_amount,
            'remainingAmount' => $debt->remaining_amount,
            'dueDate' => $debt->due_date?->toDateString(),
            'status' => $debt->status->value,
            'notes' => $debt->notes,
            'payments' => $debt->payments
                ->map(fn (DebtPayment $payment): array => [
                    'id' => $payment->id,
                    'date' => $payment->payment_date->toDateString(),
                    'amount' => $payment->amount,
                    'paymentMethod' => $payment->payment_method->value,
                    'note' => $payment->note,
                ])
                ->values()
                ->all(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public static function advisory(CropAdvisory $advisory): array
    {
        return [
            'id' => $advisory->id,
            'cropName' => $advisory->crop_name,
            'problemName' => $advisory->problem_name,
            'problemType' => $advisory->problem_type,
            'symptoms' => $advisory->symptoms,
            'preventiveAdvice' => $advisory->preventive_advice,
            'sourceName' => $advisory->source_name ?? [],
            'sourceUrl' => $advisory->source_url ?? [],
            'recommendedProducts' => $advisory->recommendedProducts
                ->map(fn (Product $product): array => self::publicProduct($product))
                ->values()
                ->all(),
        ];
    }
}
