<?php

namespace App\Http\Controllers;

use App\Actions\Pos\CreateTransactionAction;
use App\Http\Requests\Pos\StoreTransactionRequest;
use App\Models\Product;
use App\Models\Transaction;
use App\Models\User;
use App\Support\StorePresenter;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PosController extends Controller
{
    public function index(Request $request): Response
    {
        $products = Product::query()
            ->orderBy('name')
            ->get()
            ->map(fn (Product $product): array => StorePresenter::adminProduct($product))
            ->values()
            ->all();

        $recentTransactions = Transaction::query()
            ->with('items')
            ->latest('transaction_date')
            ->limit(25)
            ->get()
            ->map(fn (Transaction $transaction): array => StorePresenter::transaction($transaction))
            ->values()
            ->all();

        $receiptInvoice = $request->query('receipt');
        $selectedReceipt = null;
        if (is_string($receiptInvoice) && $receiptInvoice !== '') {
            $receiptModel = Transaction::query()
                ->with('items')
                ->where('invoice_number', $receiptInvoice)
                ->first();

            if ($receiptModel !== null) {
                $selectedReceipt = StorePresenter::transaction($receiptModel);
            }
        }

        $preselectedProductId = $request->integer('add_product');

        return Inertia::render('pos/index', [
            'products' => $products,
            'categories' => StorePresenter::productCategories(),
            'recentTransactions' => $recentTransactions,
            'selectedReceipt' => $selectedReceipt,
            'preselectedProductId' => $preselectedProductId > 0 ? $preselectedProductId : null,
        ]);
    }

    public function store(StoreTransactionRequest $request, CreateTransactionAction $createTransaction): RedirectResponse
    {
        /** @var User $cashier */
        $cashier = $request->user();

        /** @var array{
         *     customer_name: string,
         *     customer_phone?: string|null,
         *     customer_village?: string|null,
         *     payment_method: string,
         *     amount_paid: int,
         *     due_date?: string|null,
         *     crop_type?: string|null,
         *     notes?: string|null,
         *     items: array<int, array{product_id: int, quantity: int}>
         * } $validated */
        $validated = $request->validated();

        $transaction = $createTransaction->handle($cashier, $validated);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Transaksi {$transaction->invoice_number} berhasil dicatat.",
        ]);

        return to_route('pos.index', ['receipt' => $transaction->invoice_number]);
    }
}
