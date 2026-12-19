<?php

use App\Enums\ProductCategory;
use App\Models\Product;
use App\Models\User;
use App\Support\StorePresenter;
use Inertia\Testing\AssertableInertia as Assert;

test('guests cannot access inventory management', function () {
    $this->get(route('inventory.index'))->assertRedirect(route('login'));
    $this->post(route('inventory.store'), [])->assertRedirect(route('login'));
});

test('authenticated users can view inventory and low stock filter state', function () {
    $user = User::factory()->create();
    Product::factory()->create(['stock' => 3, 'min_stock' => 10]);

    $this->actingAs($user)
        ->get(route('inventory.index', ['low_stock' => 1]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('inventory/index')
            ->has('products', 1)
            ->where('initialLowStockOnly', true),
        );
});

test('authenticated users can create, update, adjust stock, soft delete, and export products', function () {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->post(route('inventory.store'), [
            'sku' => 'FNG-NEW-001',
            'name' => 'Score 250 EC',
            'category' => ProductCategory::Fungisida->value,
            'unit' => 'Botol 100 ml',
            'cost_price' => 55000,
            'selling_price' => 65000,
            'stock' => 12,
            'min_stock' => 5,
            'active_ingredient' => '',
            'target_pests' => '',
        ])
        ->assertRedirect();

    $product = Product::query()->where('sku', 'FNG-NEW-001')->firstOrFail();
    expect($product->name)->toBe('Score 250 EC')
        ->and($product->selling_price)->toBe(65000);

    $this->actingAs($user)
        ->put(route('inventory.update', $product), [
            'sku' => 'FNG-NEW-001',
            'name' => 'Score 250 EC Updated',
            'category' => ProductCategory::Fungisida->value,
            'unit' => 'Botol 100 ml',
            'cost_price' => 56000,
            'selling_price' => 68000,
            'stock' => 12,
            'min_stock' => 5,
            'active_ingredient' => 'Difenokonazol 250 g/l',
            'target_pests' => 'Bercak daun',
        ])
        ->assertRedirect();

    expect($product->refresh()->name)->toBe('Score 250 EC Updated')
        ->and($product->active_ingredient)->toBe(['Difenokonazol 250 g/l'])
        ->and($product->target_pests)->toBe(['Bercak daun']);

    $this->actingAs($user)
        ->patch(route('inventory.adjust-stock', $product), [
            'delta' => -20,
        ])
        ->assertRedirect();

    expect($product->refresh()->stock)->toBe(0);

    $exportResponse = $this->actingAs($user)->get(route('inventory.export'));
    $exportResponse->assertOk();
    expect($exportResponse->streamedContent())->toContain('FNG-NEW-001');

    $this->actingAs($user)
        ->delete(route('inventory.destroy', $product))
        ->assertRedirect();

    expect(Product::query()->find($product->id))->toBeNull()
        ->and(Product::withTrashed()->find($product->id))->not->toBeNull();
});

test('inventory supports null cost_price, custom categories, empty technical fields, and estimation flag', function (): void {
    $user = User::factory()->create();

    $response = $this->actingAs($user)->post('/inventory', [
        'sku' => 'CUSTOM-ALT-01',
        'name' => 'Hand Sprayer Elektrik 16L',
        'category' => 'Alat Semprot',
        'unit' => 'Unit',
        'cost_price' => null,
        'selling_price' => 450000,
        'stock' => 6,
        'min_stock' => 2,
        'active_ingredient' => '',
        'target_pests' => '',
        'product_info_source' => 'Label Kemasan Resmi',
        'is_cost_price_estimated' => true,
    ]);

    $response->assertRedirect();

    $product = Product::query()->where('sku', 'CUSTOM-ALT-01')->firstOrFail();

    expect($product->category)->toBe('Alat Semprot')
        ->and($product->cost_price)->toBeNull()
        ->and($product->active_ingredient)->toBeNull()
        ->and($product->target_pests)->toBeNull()
        ->and($product->product_info_source)->toBe('Label Kemasan Resmi')
        ->and($product->is_cost_price_estimated)->toBeTrue();
});

test('inventory handles multi-value postgres text arrays with internal decimal commas and keeps categories ordered cleanly', function (): void {
    $user = User::factory()->create();

    $this->actingAs($user)->post(route('inventory.store'), [
        'sku' => 'FNG-MIX-01',
        'name' => 'Produk Campuran',
        'category' => 'Pupuk Kimia / NPK',
        'unit' => '500 g',
        'cost_price' => 50000,
        'selling_price' => 65000,
        'stock' => 10,
        'min_stock' => 2,
        'active_ingredient' => 'Simoksanil 29%; Famoksadon 22,5%',
        'target_pests' => ['Busuk buah', 'Kanker batang (jeruk, apel)'],
    ])->assertRedirect();

    $product = Product::query()->where('sku', 'FNG-MIX-01')->firstOrFail();

    expect($product->category)->toBe('Pupuk Kimia/NPK')
        ->and($product->active_ingredient)->toBe(['Simoksanil 29%', 'Famoksadon 22,5%'])
        ->and($product->target_pests)->toBe(['Busuk buah', 'Kanker batang (jeruk, apel)']);

    Product::factory()->create(['category' => 'Belum Dikategorikan']);
    Product::factory()->create(['category' => 'Lainnya']);

    $categories = StorePresenter::productCategories();
    expect($categories)->not->toContain('Pupuk Kimia / NPK')
        ->and(array_slice($categories, -2))->toBe(['Lainnya', 'Belum Dikategorikan']);
});
