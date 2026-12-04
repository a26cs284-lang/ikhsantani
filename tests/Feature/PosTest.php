<?php

use App\Enums\DebtStatus;
use App\Enums\PaymentMethod;
use App\Models\Debt;
use App\Models\Product;
use App\Models\Transaction;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('guests cannot access pos', function () {
    $this->get(route('pos.index'))->assertRedirect(route('login'));
});

test('cashier can complete cash transaction and decrement stock', function () {
    $user = User::factory()->create(['name' => 'Bapak Usman Nasution']);
    $product = Product::factory()->create([
        'selling_price' => 48000,
        'cost_price' => 42000,
        'stock' => 10,
    ]);

    $response = $this->actingAs($user)->post(route('pos.transactions.store'), [
        'customer_name' => 'Pak Dadan',
        'customer_village' => 'Kp. Cihideung Sasak',
        'customer_phone' => '081394112233',
        'payment_method' => PaymentMethod::Cash->value,
        'amount_paid' => 100000,
        'items' => [
            ['product_id' => $product->id, 'quantity' => 2],
        ],
    ]);

    $trx = Transaction::query()->firstOrFail();

    $response->assertRedirect(route('pos.index', ['receipt' => $trx->invoice_number]));

    expect($trx->total_amount)->toBe(96000)
        ->and($trx->amount_paid)->toBe(100000)
        ->and($trx->debt_amount)->toBe(0)
        ->and($trx->items)->toHaveCount(1)
        ->and($product->refresh()->stock)->toBe(8)
        ->and(Debt::count())->toBe(0);

    $this->actingAs($user)
        ->get(route('pos.index', ['receipt' => $trx->invoice_number]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('pos/index')
            ->where('selectedReceipt.invoiceNumber', $trx->invoice_number),
        );
});

test('cashier can complete debt transaction and automatically create debt and dp payment', function () {
    $user = User::factory()->create();
    $product = Product::factory()->create([
        'selling_price' => 100000,
        'cost_price' => 85000,
        'stock' => 5,
    ]);

    $this->actingAs($user)->post(route('pos.transactions.store'), [
        'customer_name' => 'Pak Asep',
        'customer_village' => 'Desa Simpang',
        'payment_method' => PaymentMethod::Debt->value,
        'amount_paid' => 50000,
        'due_date' => '2026-12-30',
        'crop_type' => 'Petani Kentang',
        'items' => [
            ['product_id' => $product->id, 'quantity' => 2],
        ],
    ])->assertRedirect();

    $debt = Debt::query()->with('payments')->firstOrFail();

    expect($debt->total_amount)->toBe(200000)
        ->and($debt->paid_amount)->toBe(50000)
        ->and($debt->remaining_amount)->toBe(150000)
        ->and($debt->status)->toBe(DebtStatus::Partial)
        ->and($debt->payments)->toHaveCount(1)
        ->and($product->refresh()->stock)->toBe(3);
});

test('pos transaction fails cleanly when requested quantity exceeds stock', function () {
    $user = User::factory()->create();
    $product = Product::factory()->create([
        'selling_price' => 50000,
        'stock' => 2,
    ]);

    $this->actingAs($user)
        ->from(route('pos.index'))
        ->post(route('pos.transactions.store'), [
            'customer_name' => 'Pak Budi',
            'payment_method' => PaymentMethod::Cash->value,
            'amount_paid' => 250000,
            'items' => [
                ['product_id' => $product->id, 'quantity' => 5],
            ],
        ])
        ->assertSessionHasErrors('items');

    expect($product->refresh()->stock)->toBe(2)
        ->and(Transaction::count())->toBe(0);
});


test('pos transaction handles null cost_price, custom categories, and nullable debt crop_type or due_date', function (): void {
    $user = \App\Models\User::factory()->create();
    $product = \App\Models\Product::factory()->create([
        'sku' => 'POS-NULL-01',
        'name' => 'Selang Sprayer Tekanan Tinggi',
        'category' => 'Alat Semprot',
        'cost_price' => null,
        'selling_price' => 75000,
        'stock' => 10,
        'is_cost_price_estimated' => true,
    ]);

    $transaction = app(\App\Actions\Pos\CreateTransactionAction::class)->handle($user, [
        'customer_name' => 'Mang Uji POS',
        'customer_village' => 'Cikandang',
        'payment_method' => 'debt',
        'amount_paid' => 25000,
        'crop_type' => '',
        'due_date' => null,
        'items' => [
            ['product_id' => $product->id, 'quantity' => 2],
        ],
    ]);

    $item = $transaction->items()->firstOrFail();
    $debt = $transaction->debt()->firstOrFail();

    expect($item->category)->toBe('Alat Semprot')
        ->and($item->cost_price)->toBeNull()
        ->and($item->is_cost_price_estimated)->toBeTrue()
        ->and($debt->crop_type)->toBeNull()
        ->and($debt->due_date)->not->toBeNull()
        ->and($debt->remaining_amount)->toBe(125000);
});
