<?php

use App\Enums\DebtPaymentMethod;
use App\Enums\DebtStatus;
use App\Enums\PaymentMethod;
use App\Models\Debt;
use App\Models\Product;
use App\Models\Transaction;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Inertia\Testing\AssertableInertia as Assert;

test('guests are redirected to the login page', function () {
    $response = $this->get(route('dashboard'));
    $response->assertRedirect(route('login'));
});

test('authenticated users can visit the dashboard with operational metrics', function () {
    $this->seed(DatabaseSeeder::class);

    $user = User::factory()->create();
    $this->actingAs($user);

    $this->get(route('dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('dashboard')
            ->where('stats.productCount', 18)
            ->where('stats.lowStockCount', 3)
            ->where('stats.activeDebtsCount', 2)
            ->has('lowStockProducts', 3)
            ->has('recentTransactions', 3)
            ->has('upcomingDebts', 2)
            ->has('topProducts'),
        );
});

test('dashboard computes real cash inflow, overdue debts, and full low stock list accurately', function () {
    $user = User::factory()->create();
    $this->actingAs($user);

    foreach (range(1, 6) as $index) {
        Product::factory()->create([
            'sku' => "LOW-00{$index}",
            'stock' => 1,
            'min_stock' => 5,
            'cost_price' => 10000,
            'selling_price' => 15000,
        ]);
    }

    // Tunai 100rb (bayar 150rb -> kas masuk bersih 100rb)
    Transaction::query()->create([
        'invoice_number' => 'IKT-TEST-001',
        'transaction_date' => now(),
        'user_id' => $user->id,
        'cashier_name' => $user->name,
        'customer_name' => 'Pak Asep',
        'total_amount' => 100000,
        'payment_method' => PaymentMethod::Cash,
        'amount_paid' => 150000,
        'debt_amount' => 0,
    ]);

    // Bon tempo 200rb hari ini (tidak masuk omzet riil kecuali lewat DebtPayment)
    Transaction::query()->create([
        'invoice_number' => 'IKT-TEST-002',
        'transaction_date' => now(),
        'user_id' => $user->id,
        'cashier_name' => $user->name,
        'customer_name' => 'Pak Dadang',
        'total_amount' => 200000,
        'payment_method' => PaymentMethod::Debt,
        'amount_paid' => 0,
        'debt_amount' => 200000,
        'due_date' => now()->addDays(14)->toDateString(),
    ]);

    // Cicilan bon masuk hari ini via transfer 75rb untuk bon lewat jatuh tempo
    $overdueDebt = Debt::query()->create([
        'invoice_number' => 'IKT-OLD-001',
        'debt_date' => now()->subDays(40)->toDateString(),
        'customer_name' => 'Mang Ujang',
        'total_amount' => 250000,
        'paid_amount' => 75000,
        'remaining_amount' => 175000,
        'due_date' => now()->subDays(5)->toDateString(),
        'status' => DebtStatus::Partial,
    ]);

    $overdueDebt->payments()->create([
        'payment_date' => now()->toDateString(),
        'amount' => 75000,
        'payment_method' => DebtPaymentMethod::Transfer,
        'note' => 'Cicilan lewat transfer',
        'recorded_by' => $user->id,
    ]);

    $this->get(route('dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('dashboard')
            ->where('stats.lowStockCount', 6)
            ->has('lowStockProducts', 6)
            ->where('stats.todayRevenue', 300000)
            ->where('stats.todayCreditCreated', 200000)
            ->where('stats.todayCashIn', 100000)
            ->where('stats.todayTransferIn', 75000)
            ->where('stats.todayDebtCollected', 75000)
            ->where('stats.todayMoneyIn', 175000)
            ->where('stats.overdueDebtsCount', 1)
            ->where('stats.overdueRemainingDebt', 175000),
        );
});
