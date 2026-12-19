<?php

use App\Enums\DebtPaymentMethod;
use App\Enums\DebtStatus;
use App\Enums\PaymentMethod;
use App\Models\Debt;
use App\Models\DebtPayment;
use App\Models\Product;
use App\Models\StoreSetting;
use App\Models\Transaction;
use App\Models\TransactionItem;

test('analytics snapshot endpoint fails closed when token is not configured', function (): void {
    config()->set('services.analytics.token', null);

    $this->getJson('/api/analytics/snapshot')
        ->assertServiceUnavailable();
});

test('analytics snapshot endpoint rejects missing or invalid bearer tokens', function (): void {
    config()->set('services.analytics.token', 'secret-analytics-token');

    $this->getJson('/api/analytics/snapshot')
        ->assertUnauthorized();

    $this->withToken('wrong-token')
        ->getJson('/api/analytics/snapshot')
        ->assertUnauthorized();
});

test('analytics snapshot returns live products, transactions, debts, and supports date filtering', function (): void {
    config()->set('services.analytics.token', 'secret-analytics-token');

    StoreSetting::factory()->create(['name' => 'IkhsanTani']);

    $activeProduct = Product::factory()->create([
        'sku' => 'API-PRD-01',
        'name' => 'Admil 160 SL',
        'active_ingredient' => ['Amonium glufosinat 160 g/l (setara glufosinat 146,2 g/l)'],
        'target_pests' => ['Gulma berdaun lebar', 'Rumput'],
        'stock' => 14,
        'min_stock' => 5,
    ]);

    $deletedProduct = Product::factory()->create(['sku' => 'API-DEL-01']);
    $deletedProduct->delete();

    $oldTx = Transaction::factory()->create([
        'invoice_number' => 'IKT-20260901-001',
        'transaction_date' => '2026-09-01 10:00:00',
        'payment_method' => PaymentMethod::Cash,
        'total_amount' => 95000,
        'amount_paid' => 95000,
        'debt_amount' => 0,
    ]);

    $novTx = Transaction::factory()->create([
        'invoice_number' => 'IKT-20261110-001',
        'transaction_date' => '2026-11-10 14:30:00',
        'payment_method' => PaymentMethod::Debt,
        'total_amount' => 190000,
        'amount_paid' => 50000,
        'debt_amount' => 140000,
    ]);

    TransactionItem::factory()->create([
        'transaction_id' => $oldTx->id,
        'product_id' => $activeProduct->id,
        'product_sku' => $activeProduct->sku,
        'product_name' => $activeProduct->name,
        'quantity' => 1,
        'unit_price' => 95000,
        'subtotal' => 95000,
    ]);

    TransactionItem::factory()->create([
        'transaction_id' => $novTx->id,
        'product_id' => $activeProduct->id,
        'product_sku' => $activeProduct->sku,
        'product_name' => $activeProduct->name,
        'quantity' => 2,
        'unit_price' => 95000,
        'subtotal' => 190000,
    ]);

    $debt = Debt::factory()->create([
        'transaction_id' => $novTx->id,
        'invoice_number' => $novTx->invoice_number,
        'debt_date' => '2026-11-10',
        'due_date' => '2026-12-10',
        'total_amount' => 190000,
        'paid_amount' => 50000,
        'remaining_amount' => 140000,
        'status' => DebtStatus::Partial,
    ]);

    DebtPayment::factory()->create([
        'debt_id' => $debt->id,
        'payment_date' => '2026-11-10',
        'amount' => 50000,
        'payment_method' => DebtPaymentMethod::Cash,
    ]);

    $response = $this->withToken('secret-analytics-token')
        ->getJson('/api/analytics/snapshot')
        ->assertOk();

    $response->assertJsonPath('meta.store_name', 'IkhsanTani')
        ->assertJsonPath('meta.counts.products', 1)
        ->assertJsonPath('meta.counts.transactions', 2)
        ->assertJsonPath('meta.counts.transaction_items', 2)
        ->assertJsonPath('meta.counts.debts', 1)
        ->assertJsonPath('meta.counts.debt_payments', 1)
        ->assertJsonPath('products.0.sku', 'API-PRD-01')
        ->assertJsonPath('products.0.active_ingredient', ['Amonium glufosinat 160 g/l (setara glufosinat 146,2 g/l)'])
        ->assertJsonPath('products.0.target_pests', ['Gulma berdaun lebar', 'Rumput']);

    $filtered = $this->withHeaders(['X-Analytics-Token' => 'secret-analytics-token'])
        ->getJson('/api/analytics/snapshot?from=2026-11-01&to=2026-11-30')
        ->assertOk();

    $filtered->assertJsonPath('meta.counts.transactions', 1)
        ->assertJsonPath('meta.counts.transaction_items', 1)
        ->assertJsonPath('transactions.0.invoice_number', 'IKT-20261110-001');

    $this->withToken('secret-analytics-token')
        ->getJson('/api/analytics/snapshot?from=2026-11-10&to=2026-11-01')
        ->assertUnprocessable();
});
