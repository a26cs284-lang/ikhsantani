<?php

use App\Enums\AdvisoryProblemType;
use App\Enums\DebtStatus;
use App\Enums\PaymentMethod;
use App\Enums\ProductCategory;
use App\Models\CropAdvisory;
use App\Models\Debt;
use App\Models\DebtPayment;
use App\Models\Product;
use App\Models\StoreSetting;
use App\Models\Transaction;
use App\Models\TransactionItem;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Support\Facades\Hash;

test('database seeder only creates owner account without dummy store data', function () {
    $this->seed(DatabaseSeeder::class);

    $owner = User::query()->where('email', 'usmannasution141@gmail.com')->firstOrFail();

    expect(User::count())->toBe(1)
        ->and($owner->name)->toBe('Bapak Usman Nasution')
        ->and($owner->email_verified_at)->not->toBeNull()
        ->and(Hash::check('password', $owner->password))->toBeTrue()
        ->and(User::query()->where('email', 'test@example.com')->exists())->toBeFalse()
        ->and(StoreSetting::count())->toBe(0)
        ->and(Product::count())->toBe(0)
        ->and(Transaction::count())->toBe(0)
        ->and(TransactionItem::count())->toBe(0)
        ->and(Debt::count())->toBe(0)
        ->and(DebtPayment::count())->toBe(0)
        ->and(CropAdvisory::count())->toBe(0);
});

test('database seeder is idempotent when run multiple times', function () {
    $this->seed(DatabaseSeeder::class);
    $this->seed(DatabaseSeeder::class);

    expect(User::count())->toBe(1)
        ->and(StoreSetting::count())->toBe(0)
        ->and(Product::count())->toBe(0)
        ->and(Transaction::count())->toBe(0)
        ->and(Debt::count())->toBe(0)
        ->and(CropAdvisory::count())->toBe(0);
});

test('domain models preserve database structure and relations', function () {
    $owner = User::factory()->create();
    StoreSetting::factory()->create(['name' => 'IkhsanTani']);

    $lowStockProduct = Product::factory()->create([
        'category' => ProductCategory::Fungisida->value,
        'stock' => 4,
        'min_stock' => 10,
        'is_cost_price_estimated' => true,
    ]);
    $normalProduct = Product::factory()->create([
        'stock' => 20,
        'min_stock' => 5,
    ]);

    $debtTransaction = Transaction::factory()->create([
        'user_id' => $owner->id,
        'payment_method' => PaymentMethod::Debt,
        'total_amount' => 200000,
        'amount_paid' => 50000,
        'debt_amount' => 150000,
    ]);

    TransactionItem::factory()->create([
        'transaction_id' => $debtTransaction->id,
        'product_id' => $lowStockProduct->id,
    ]);
    TransactionItem::factory()->create([
        'transaction_id' => $debtTransaction->id,
        'product_id' => $normalProduct->id,
    ]);

    $debt = Debt::factory()->create([
        'transaction_id' => $debtTransaction->id,
        'invoice_number' => $debtTransaction->invoice_number,
        'total_amount' => 200000,
        'paid_amount' => 50000,
        'remaining_amount' => 150000,
        'status' => DebtStatus::Partial,
    ]);

    DebtPayment::factory()->create([
        'debt_id' => $debt->id,
        'amount' => 50000,
        'recorded_by' => $owner->id,
    ]);

    $advisory = CropAdvisory::factory()->create([
        'problem_type' => AdvisoryProblemType::PenyakitJamur->value,
    ]);
    $advisory->recommendedProducts()->attach([
        $lowStockProduct->id => ['sort_order' => 0],
        $normalProduct->id => ['sort_order' => 1],
    ]);

    expect(StoreSetting::query()->firstOrFail()->name)->toBe('IkhsanTani')
        ->and(Product::lowStock()->count())->toBe(1)
        ->and($lowStockProduct->is_cost_price_estimated)->toBeTrue()
        ->and($lowStockProduct->isLowStock())->toBeTrue()
        ->and($debtTransaction->items)->toHaveCount(2)
        ->and($debtTransaction->debt)->not->toBeNull()
        ->and($debtTransaction->debt?->status)->toBe(DebtStatus::Partial)
        ->and($debtTransaction->debt?->payments)->toHaveCount(1)
        ->and($advisory->recommendedProducts)->toHaveCount(2);
});
