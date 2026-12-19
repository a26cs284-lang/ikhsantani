<?php

use App\Models\CropAdvisory;
use App\Models\Product;
use App\Models\StoreSetting;

test('ai catalog endpoint fails closed when token is not configured', function (): void {
    config()->set('services.ai.token', null);

    $this->getJson(route('api.ai.catalog'))
        ->assertServiceUnavailable();
});

test('ai catalog endpoint rejects missing or invalid bearer tokens', function (): void {
    config()->set('services.ai.token', 'secret-ai-token');

    $this->getJson(route('api.ai.catalog'))
        ->assertUnauthorized();

    $this->withToken('wrong-token')
        ->getJson(route('api.ai.catalog'))
        ->assertUnauthorized();
});

test('ai catalog endpoint returns active products without cost price and advisories', function (): void {
    config()->set('services.ai.token', 'secret-ai-token');

    StoreSetting::factory()->create(['name' => 'IkhsanTani']);

    $activeProduct = Product::factory()->create([
        'sku' => 'AI-PRD-01',
        'name' => 'Antracol 70 WP',
        'cost_price' => 35000,
        'selling_price' => 45000,
        'stock' => 10,
        'active_ingredient' => ['Propineb 70%'],
        'target_pests' => ['Bercak daun'],
        'product_info_source' => 'Label Kemasan Resmi Bayer',
    ]);

    $deletedProduct = Product::factory()->create(['sku' => 'AI-DEL-01']);
    $deletedProduct->delete();

    $advisory = CropAdvisory::factory()->create([
        'crop_name' => 'Tomat',
        'problem_name' => 'Bercak Daun',
    ]);
    $advisory->recommendedProducts()->attach($activeProduct->id, ['sort_order' => 0]);

    $this->withToken('secret-ai-token')
        ->getJson(route('api.ai.catalog'))
        ->assertOk()
        ->assertJsonPath('meta.store_name', 'IkhsanTani')
        ->assertJsonPath('meta.counts.products', 1)
        ->assertJsonPath('meta.counts.advisories', 1)
        ->assertJsonPath('products.0.sku', 'AI-PRD-01')
        ->assertJsonPath('products.0.selling_price', 45000)
        ->assertJsonPath('products.0.active_ingredient', ['Propineb 70%'])
        ->assertJsonPath('products.0.target_pests', ['Bercak daun'])
        ->assertJsonPath('products.0.product_info_source', 'Label Kemasan Resmi Bayer')
        ->assertJsonMissingPath('products.0.cost_price')
        ->assertJsonPath('advisories.0.recommended_product_ids.0', $activeProduct->id);

    $this->withHeaders(['X-AI-Token' => 'secret-ai-token'])
        ->getJson(route('api.ai.catalog'))
        ->assertOk();
});
