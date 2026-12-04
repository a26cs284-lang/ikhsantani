<?php

namespace App\Actions\Pos;

use App\Enums\DebtPaymentMethod;
use App\Enums\DebtStatus;
use App\Enums\PaymentMethod;
use App\Models\Debt;
use App\Models\Product;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class CreateTransactionAction
{
    /**
     * Execute a POS sale atomically, decrementing stock and recording any bon/debt.
     *
     * @param  array{
     *     customer_name: string,
     *     customer_phone?: string|null,
     *     customer_village?: string|null,
     *     payment_method: string,
     *     amount_paid: int,
     *     due_date?: string|null,
     *     crop_type?: string|null,
     *     notes?: string|null,
     *     items: array<int, array{product_id: int, quantity: int}>
     * }  $payload
     */
    public function handle(User $cashier, array $payload): Transaction
    {
        return DB::transaction(function () use ($cashier, $payload): Transaction {
            $requestedQuantities = [];
            foreach ($payload['items'] as $item) {
                $productId = (int) $item['product_id'];
                $requestedQuantities[$productId] = ($requestedQuantities[$productId] ?? 0) + (int) $item['quantity'];
            }

            $productIds = array_keys($requestedQuantities);
            $products = Product::query()
                ->whereIn('id', $productIds)
                ->orderBy('id')
                ->lockForUpdate()
                ->get()
                ->keyBy('id');

            $totalAmount = 0;
            $itemSnapshots = [];

            foreach ($requestedQuantities as $productId => $quantity) {
                $product = $products->get($productId);

                if ($product === null) {
                    throw ValidationException::withMessages([
                        'items' => 'Produk yang dipilih tidak ditemukan.',
                    ]);
                }

                if ($product->stock < $quantity) {
                    throw ValidationException::withMessages([
                        'items' => "Stok {$product->name} hanya tersedia {$product->stock} {$product->unit}.",
                    ]);
                }

                $subtotal = $product->selling_price * $quantity;
                $totalAmount += $subtotal;

                $itemSnapshots[] = [
                    'product' => $product,
                    'quantity' => $quantity,
                    'subtotal' => $subtotal,
                ];
            }

            $paymentMethod = PaymentMethod::from($payload['payment_method']);
            $amountPaid = (int) $payload['amount_paid'];

            if (in_array($paymentMethod, [PaymentMethod::Cash, PaymentMethod::Transfer], true) && $amountPaid < $totalAmount) {
                throw ValidationException::withMessages([
                    'amount_paid' => 'Nominal pembayaran yang diterima kurang dari total belanja.',
                ]);
            }

            if ($paymentMethod === PaymentMethod::Debt && $amountPaid >= $totalAmount) {
                throw ValidationException::withMessages([
                    'amount_paid' => 'Jika uang muka sudah melunasi total belanja, gunakan metode Tunai atau Transfer.',
                ]);
            }

            $debtAmount = $paymentMethod === PaymentMethod::Debt
                ? max(0, $totalAmount - $amountPaid)
                : 0;

            $dueDate = $paymentMethod === PaymentMethod::Debt
                ? ($payload['due_date'] ?? now()->addDays(30)->toDateString())
                : null;

            $transactionDate = now();
            $invoiceNumber = $this->generateInvoiceNumber($transactionDate->format('Ymd'));

            $transaction = Transaction::query()->create([
                'invoice_number' => $invoiceNumber,
                'transaction_date' => $transactionDate,
                'user_id' => $cashier->id,
                'cashier_name' => $cashier->name,
                'customer_name' => trim($payload['customer_name']),
                'customer_phone' => isset($payload['customer_phone']) && trim($payload['customer_phone']) !== ''
                    ? trim($payload['customer_phone'])
                    : null,
                'customer_village' => isset($payload['customer_village']) && trim($payload['customer_village']) !== ''
                    ? trim($payload['customer_village'])
                    : null,
                'total_amount' => $totalAmount,
                'payment_method' => $paymentMethod,
                'amount_paid' => $amountPaid,
                'debt_amount' => $debtAmount,
                'due_date' => $dueDate,
                'notes' => isset($payload['notes']) && trim($payload['notes']) !== ''
                    ? trim($payload['notes'])
                    : null,
            ]);

            foreach ($itemSnapshots as $snapshot) {
                /** @var Product $product */
                $product = $snapshot['product'];
                /** @var int $quantity */
                $quantity = $snapshot['quantity'];

                $transaction->items()->create([
                    'product_id' => $product->id,
                    'product_sku' => $product->sku,
                    'product_name' => $product->name,
                    'category' => $product->category,
                    'unit' => $product->unit,
                    'unit_price' => $product->selling_price,
                    'cost_price' => $product->cost_price,
                    'is_cost_price_estimated' => $product->is_cost_price_estimated,
                    'quantity' => $quantity,
                    'subtotal' => $snapshot['subtotal'],
                ]);

                $product->update([
                    'stock' => max(0, $product->stock - $quantity),
                    'last_updated_at' => $transactionDate->toDateString(),
                ]);
            }

            if ($paymentMethod === PaymentMethod::Debt && $debtAmount > 0) {
                $cropType = isset($payload['crop_type']) && trim($payload['crop_type']) !== ''
                    ? trim($payload['crop_type'])
                    : null;

                $debt = Debt::query()->create([
                    'transaction_id' => $transaction->id,
                    'invoice_number' => $invoiceNumber,
                    'debt_date' => $transactionDate->toDateString(),
                    'customer_name' => $transaction->customer_name,
                    'customer_phone' => $transaction->customer_phone,
                    'customer_village' => $transaction->customer_village ?? 'Cikajang, Garut',
                    'crop_type' => $cropType,
                    'total_amount' => $totalAmount,
                    'paid_amount' => $amountPaid,
                    'remaining_amount' => $debtAmount,
                    'due_date' => $dueDate,
                    'status' => $amountPaid > 0 ? DebtStatus::Partial : DebtStatus::Unpaid,
                    'notes' => $transaction->notes,
                ]);

                if ($amountPaid > 0) {
                    $debt->payments()->create([
                        'payment_date' => $transactionDate->toDateString(),
                        'amount' => $amountPaid,
                        'payment_method' => DebtPaymentMethod::Cash,
                        'note' => 'Uang muka / DP saat pengambilan barang',
                        'recorded_by' => $cashier->id,
                    ]);
                }
            }

            return $transaction->load('items');
        });
    }

    private function generateInvoiceNumber(string $dateStamp): string
    {
        $prefix = "IKT-{$dateStamp}-";

        $latestInvoice = Transaction::query()
            ->where('invoice_number', 'like', "{$prefix}%")
            ->orderByDesc('invoice_number')
            ->value('invoice_number');

        $nextSequence = 1;
        if (is_string($latestInvoice) && str_starts_with($latestInvoice, $prefix)) {
            $suffix = substr($latestInvoice, strlen($prefix));
            if (ctype_digit($suffix)) {
                $nextSequence = ((int) $suffix) + 1;
            }
        }

        return $prefix.str_pad((string) $nextSequence, 3, '0', STR_PAD_LEFT);
    }
}
