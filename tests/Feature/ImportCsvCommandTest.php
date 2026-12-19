<?php

use App\Enums\DebtPaymentMethod;
use App\Enums\DebtStatus;
use App\Enums\PaymentMethod;
use App\Models\CropAdvisory;
use App\Models\Debt;
use App\Models\DebtPayment;
use App\Models\Product;
use App\Models\StoreSetting;
use App\Models\Transaction;
use App\Models\TransactionItem;
use App\Models\User;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Hash;

/**
 * @param  array<int, string>  $headers
 * @param  array<int, array<int, mixed>>  $rows
 */
function writeCsvTable(string $directory, string $table, array $headers, array $rows, bool $withBom = false): void
{
    $path = $directory.DIRECTORY_SEPARATOR.$table.'.csv';
    $handle = fopen($path, 'wb');
    if ($handle === false) {
        throw new RuntimeException("Unable to write {$path}");
    }

    if ($withBom) {
        fwrite($handle, "\xEF\xBB\xBF");
    }

    fputcsv($handle, $headers);
    foreach ($rows as $row) {
        fputcsv($handle, $row);
    }
    fclose($handle);
}

test('app:import-csv imports relational csv tables with nullable columns, custom categories, and flags', function (): void {
    $dir = storage_path('framework/testing/csv-import-'.uniqid('', true));
    File::ensureDirectoryExists($dir);

    try {
        writeCsvTable($dir, 'users', ['id', 'name', 'email', 'password'], [
            [1, 'Pemilik Uji', 'owner@ikhsantani.test', 'rahasia123'],
        ], withBom: true);

        writeCsvTable($dir, 'store_settings', [
            'id', 'name', 'owner_name', 'phone', 'email', 'address', 'business_hours',
        ], [
            [1, 'IkhsanTani', 'Pak Ikhsan', '08123456789', 'owner@ikhsantani.test', 'Cikajang, Garut', '07:00 - 17:00 WIB'],
        ]);

        writeCsvTable($dir, 'products', [
            'id', 'sku', 'name', 'category', 'unit', 'cost_price', 'selling_price', 'stock', 'min_stock',
            'active_ingredient', 'target_pests', 'product_info_source',
            'is_cost_price_estimated',
        ], [
            [
                10, 'ALT-SPU-01', 'Nozzle Kuningan 4 Lubang', 'Alat Semprot', 'Pcs', 'NULL', 45000, 8, 2,
                '', 'NULL', 'Katalog Supplier Resmi',
                'tidak',
            ],
        ]);

        writeCsvTable($dir, 'transactions', [
            'id', 'invoice_number', 'transaction_date', 'user_id', 'cashier_name', 'customer_name', 'customer_village',
            'payment_method', 'total_amount', 'amount_paid', 'debt_amount',
        ], [
            [
                20, 'IKT-CSV-001', '2026-11-30 09:00:00', 1, 'Pemilik Uji', 'Mang Asep', '',
                'debt', 45000, 15000, 30000,
            ],
        ]);

        writeCsvTable($dir, 'transaction_items', [
            'id', 'transaction_id', 'product_id', 'product_sku', 'product_name', 'category', 'unit',
            'unit_price', 'cost_price', 'is_cost_price_estimated', 'quantity', 'subtotal',
        ], [
            [
                30, 20, 10, 'ALT-SPU-01', 'Nozzle Kuningan 4 Lubang', 'Alat Semprot', 'Pcs',
                45000, '', 'false', 1, 45000,
            ],
        ]);

        writeCsvTable($dir, 'debts', [
            'id', 'transaction_id', 'invoice_number', 'debt_date', 'customer_name', 'customer_village',
            'customer_phone', 'crop_type', 'total_amount', 'paid_amount', 'remaining_amount',
            'status', 'due_date',
        ], [
            [
                40, 20, 'IKT-CSV-001', '2026-11-30', 'Mang Asep', 'NULL',
                '0811111111', '', 45000, 15000, 30000,
                'partial', 'NULL',
            ],
        ]);

        writeCsvTable($dir, 'debt_payments', [
            'id', 'debt_id', 'amount', 'payment_date', 'payment_method', 'note', 'recorded_by',
        ], [
            [50, 40, 15000, '2026-11-30 09:00:00', 'cash', 'DP awal', 1],
        ]);

        writeCsvTable($dir, 'crop_advisories', [
            'id', 'crop_name', 'problem_type', 'problem_name', 'symptoms',
            'preventive_advice', 'source_name', 'source_url',
        ], [
            [
                60, 'Kentang', 'Bakteri Daun', 'Layu Bakteri Ralstonia', 'Daun layu mendadak',
                'Cabut tanaman sakit dan ikuti petunjuk kemasan produk yang sesuai', 'Balitsa Kementan', 'https://example.org/balitsa',
            ],
        ]);

        writeCsvTable($dir, 'crop_advisory_product', [
            'id', 'crop_advisory_id', 'product_id', 'sort_order',
        ], [
            [1, 60, 10, 1],
        ]);

        $this->artisan('app:import-csv', ['path' => $dir, '--fresh' => true])
            ->assertSuccessful();

        $user = User::query()->findOrFail(1);
        expect(Hash::check('rahasia123', $user->password))->toBeTrue();

        $product = Product::query()->findOrFail(10);
        expect($product->category)->toBe('Alat Semprot')
            ->and($product->cost_price)->toBeNull()
            ->and($product->active_ingredient)->toBeNull()
            ->and($product->target_pests)->toBeNull()
            ->and($product->product_info_source)->toBe('Katalog Supplier Resmi')
            ->and($product->is_cost_price_estimated)->toBeFalse();

        $transaction = Transaction::query()->findOrFail(20);
        expect($transaction->payment_method)->toBe(PaymentMethod::Debt)
            ->and($transaction->customer_village)->toBeNull();

        $item = TransactionItem::query()->findOrFail(30);
        expect($item->cost_price)->toBeNull()
            ->and($item->is_cost_price_estimated)->toBeFalse();

        $debt = Debt::query()->findOrFail(40);
        expect($debt->status)->toBe(DebtStatus::Partial)
            ->and($debt->crop_type)->toBeNull()
            ->and($debt->due_date)->toBeNull()
            ->and($debt->customer_village)->toBeNull();

        $payment = DebtPayment::query()->findOrFail(50);
        expect($payment->payment_method)->toBe(DebtPaymentMethod::Cash);

        $advisory = CropAdvisory::query()->findOrFail(60);
        expect($advisory->problem_type)->toBe('Bakteri Daun')
            ->and($advisory->source_name)->toBe(['Balitsa Kementan'])
            ->and($advisory->source_url)->toBe(['https://example.org/balitsa'])
            ->and($advisory->recommendedProducts)->toHaveCount(1);
    } finally {
        File::deleteDirectory($dir);
    }
});

test('app:import-csv imports official impor_final dataset cleanly while preserving store_settings', function (): void {
    $imporDir = base_path('impor_final');
    if (! is_dir($imporDir)) {
        $this->markTestSkipped('Official impor_final directory is not present.');
    }

    StoreSetting::factory()->create(['name' => 'IkhsanTani']);

    $this->artisan('app:import-csv', ['path' => $imporDir, '--fresh' => true])
        ->assertSuccessful();

    expect(StoreSetting::count())->toBe(1)
        ->and(Product::count())->toBe(189)
        ->and(CropAdvisory::count())->toBe(35)
        ->and(Transaction::count())->toBe(782)
        ->and(TransactionItem::count())->toBe(1406)
        ->and(Debt::count())->toBe(188)
        ->and(DebtPayment::count())->toBe(115);

    $admil = Product::query()->findOrFail(2);
    expect($admil->active_ingredient)->toBe(['Amonium glufosinat 160 g/l (setara glufosinat 146,2 g/l)']);

    $adv23 = CropAdvisory::query()->findOrFail(23);
    expect($adv23->source_name)->toHaveCount(1)
        ->and($adv23->source_url)->toHaveCount(3);
});

test('app:import-csv rolls back changes on invalid csv values and fails on missing directory', function (): void {
    $this->artisan('app:import-csv', ['path' => storage_path('framework/testing/non-existent-csv-dir')])
        ->assertFailed();

    $dir = storage_path('framework/testing/csv-import-fail-'.uniqid('', true));
    File::ensureDirectoryExists($dir);

    try {
        writeCsvTable($dir, 'products', [
            'id', 'sku', 'name', 'category', 'unit', 'cost_price', 'selling_price', 'stock', 'min_stock',
        ], [
            [1, 'SKU-ROLLBACK', 'Produk Rollback', 'Fungisida', 'Botol', 10000, 15000, 5, 1],
        ]);

        writeCsvTable($dir, 'transactions', [
            'id', 'invoice_number', 'transaction_date', 'cashier_name', 'customer_name', 'payment_method', 'total_amount', 'amount_paid', 'debt_amount',
        ], [
            [1, 'IKT-BAD', '2026-11-30 10:00:00', 'Kasir Uji', 'Mang Uji', 'kredit_invalid', 15000, 0, 15000],
        ]);

        $this->artisan('app:import-csv', ['path' => $dir])
            ->assertFailed();

        expect(Product::query()->where('sku', 'SKU-ROLLBACK')->exists())->toBeFalse();
    } finally {
        File::deleteDirectory($dir);
    }
});
