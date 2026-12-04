<?php

use App\Enums\ProductCategory;
use App\Models\Product;
use App\Models\StoreSetting;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('guests can view the public catalog without exposing cost prices', function () {
    StoreSetting::factory()->create();
    Product::factory()->create([
        'sku' => 'FNG-TEST-001',
        'name' => 'Antracol Test',
        'category' => ProductCategory::Fungisida,
        'cost_price' => 42000,
        'selling_price' => 48000,
        'stock' => 12,
    ]);

    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('catalog/public')
            ->has('products', 1)
            ->where('products.0.sku', 'FNG-TEST-001')
            ->where('products.0.sellingPrice', 48000)
            ->missing('products.0.costPrice')
            ->missing('navCounts'),
        );
});

test('authenticated users can also view the public catalog', function () {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->get(route('home'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('catalog/public'),
        );
});


test('public catalog renders products with nullable technical fields without exposing cost prices', function (): void {
    \App\Models\Product::factory()->create([
        'sku' => 'REAL-CAT-01',
        'name' => 'Obat Asli Katalog',
        'active_ingredient' => null,
        'target_pests' => null,
    ]);

    $this->get('/')
        ->assertOk()
        ->assertInertia(fn (\Inertia\Testing\AssertableInertia $page) => $page
            ->component('catalog/public')
            ->has('products', 1)
            ->where('products.0.sku', 'REAL-CAT-01')
            ->missing('products.0.isStockDummy')
            ->missing('products.0.costPrice')
        );
});
