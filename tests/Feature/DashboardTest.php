<?php

use App\Enums\DebtPaymentMethod;
use App\Enums\DebtStatus;
use App\Enums\PaymentMethod;
use App\Models\Debt;
use App\Models\Product;
use App\Models\Transaction;
use App\Models\TransactionItem;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('guests are redirected to the login page', function () {
    $response = $this->get(route('dashboard'));
    $response->assertRedirect(route('login'));
});

test('authenticated users can visit the dashboard with operational metrics', function () {
    $user = User::factory()->create();
    $this->actingAs($user);

    $normalProduct = Product::factory()->create([
        'name' => 'NPK Mutiara 16-16-16',
        'stock' => 25,
        'min_stock' => 5,
    ]);
    $firstLowStockProduct = Product::factory()->create([
        'name' => 'Amistartop 325 SC',
        'stock' => 2,
        'min_stock' => 10,
    ]);
    Product::factory()->count(2)->create([
        'stock' => 3,
        'min_stock' => 10,
    ]);

    foreach (range(1, 3) as $index) {
        $transaction = Transaction::factory()->create([
            'user_id' => $user->id,
            'cashier_name' => $user->name,
        ]);

        $product = $index === 1 ? $firstLowStockProduct : $normalProduct;

        TransactionItem::factory()->create([
            'transaction_id' => $transaction->id,
            'product_id' => $product->id,
            'product_sku' => $product->sku,
            'product_name' => $product->name,
        ]);
    }

    Debt::factory()->count(2)->create([
        'transaction_id' => null,
        'status' => DebtStatus::Unpaid,
    ]);
    Debt::factory()->create([
        'transaction_id' => null,
        'remaining_amount' => 0,
        'status' => DebtStatus::Paid,
    ]);

    $this->get(route('dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('dashboard')
            ->where('stats.productCount', 4)
            ->where('stats.lowStockCount', 3)
            ->where('stats.activeDebtsCount', 2)
            ->has('lowStockProducts', 3)
            ->has('recentTransactions', 3)
            ->has('upcomingDebts', 2)
            ->has('topProducts', 2),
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

test('dashboard provides activitySnapshot fallback when transactions exist only in historical dates', function () {
    $user = User::factory()->create();
    $this->actingAs($user);

    $product = Product::factory()->create([
        'name' => 'Pupuk Uji Historis',
        'unit' => '1 kg',
        'stock' => 20,
        'min_stock' => 5,
    ]);

    $historicalDate = now()->subDays(40);

    $tx = Transaction::query()->create([
        'invoice_number' => 'IKT-HIST-001',
        'transaction_date' => $historicalDate,
        'user_id' => $user->id,
        'cashier_name' => $user->name,
        'customer_name' => 'Pak Tani',
        'total_amount' => 150000,
        'payment_method' => PaymentMethod::Cash,
        'amount_paid' => 150000,
        'debt_amount' => 0,
    ]);

    TransactionItem::query()->create([
        'transaction_id' => $tx->id,
        'product_id' => $product->id,
        'product_sku' => $product->sku,
        'product_name' => $product->name,
        'category' => $product->category,
        'unit' => $product->unit,
        'unit_price' => 50000,
        'cost_price' => 40000,
        'is_cost_price_estimated' => false,
        'quantity' => 3,
        'subtotal' => 150000,
    ]);

    $this->get(route('dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('dashboard')
            ->where('stats.todayRevenue', 0)
            ->where('stats.monthRevenue', 0)
            ->has('topProducts', 0)
            ->where('activitySnapshot.latestDate', $historicalDate->toDateString())
            ->where('activitySnapshot.latestDay.revenue', 150000)
            ->where('activitySnapshot.latestDay.transactionsCount', 1)
            ->where('activitySnapshot.latestMonth.revenue', 150000)
            ->has('activitySnapshot.latestTopProducts', 1)
            ->where('activitySnapshot.latestTopProducts.0.productName', 'Pupuk Uji Historis'),
        );
});

test('analytics dashboard url is shared safely only for authenticated users with valid http urls', function () {
    config()->set('services.analytics.dashboard_url', 'http://localhost:8501');

    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('analyticsDashboardUrl', null),
        );

    $user = User::factory()->create();
    $this->actingAs($user)
        ->get(route('dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('analyticsDashboardUrl', 'http://localhost:8501'),
        );

    config()->set('services.analytics.dashboard_url', 'javascript:alert(1)');

    $this->actingAs($user)
        ->get(route('dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('analyticsDashboardUrl', null),
        );
});
