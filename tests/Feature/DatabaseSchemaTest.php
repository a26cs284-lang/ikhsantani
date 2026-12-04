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
use Database\Seeders\DatabaseSeeder;

test('ikhsan tani seeder populates complete database structure and relations', function () {
    $this->seed(DatabaseSeeder::class);

    expect(StoreSetting::count())->toBe(1)
        ->and(StoreSetting::query()->firstOrFail()->name)->toBe('IkhsanTani')
        ->and(Product::count())->toBe(18)
        ->and(Product::lowStock()->count())->toBe(3)
        ->and(Transaction::count())->toBe(3)
        ->and(TransactionItem::count())->toBe(6)
        ->and(Debt::count())->toBe(3)
        ->and(DebtPayment::count())->toBe(2)
        ->and(CropAdvisory::count())->toBe(5);

    $product = Product::query()->where('sku', 'FNG-AMI-100')->firstOrFail();
    expect($product->category)->toBe(ProductCategory::Fungisida->value)
        ->and($product->is_cost_price_estimated)->toBeTrue()
        ->and($product->isLowStock())->toBeTrue();

    $debtTransaction = Transaction::query()->where('invoice_number', 'IKT-20261026-002')->firstOrFail();
    expect($debtTransaction->payment_method)->toBe(PaymentMethod::Debt)
        ->and($debtTransaction->items)->toHaveCount(2)
        ->and($debtTransaction->debt)->not->toBeNull()
        ->and($debtTransaction->debt?->status)->toBe(DebtStatus::Partial)
        ->and($debtTransaction->debt?->payments)->toHaveCount(1);

    $advisory = CropAdvisory::query()->where('crop_name', 'Tomat & Kentang')->firstOrFail();
    expect($advisory->problem_type)->toBe(AdvisoryProblemType::PenyakitJamur->value)
        ->and($advisory->recommendedProducts)->toHaveCount(3);
});

test('ikhsan tani seeder is idempotent when run multiple times', function () {
    $this->seed(DatabaseSeeder::class);
    $this->seed(DatabaseSeeder::class);

    expect(StoreSetting::count())->toBe(1)
        ->and(StoreSetting::query()->firstOrFail()->name)->toBe('IkhsanTani')
        ->and(Product::count())->toBe(18)
        ->and(Transaction::count())->toBe(3)
        ->and(TransactionItem::count())->toBe(6)
        ->and(Debt::count())->toBe(3)
        ->and(DebtPayment::count())->toBe(2)
        ->and(CropAdvisory::count())->toBe(5);
});
