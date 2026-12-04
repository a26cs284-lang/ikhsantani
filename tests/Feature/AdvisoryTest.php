<?php

use App\Models\CropAdvisory;
use App\Models\Product;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('guests cannot access pest consultation advisories', function () {
    $this->get(route('advisories.index'))->assertRedirect(route('login'));
});

test('authenticated user can view crop advisories with recommended products', function () {
    $user = User::factory()->create();
    $product = Product::factory()->create(['name' => 'Antracol 70 WP']);
    $advisory = CropAdvisory::factory()->create(['crop_name' => 'Tomat & Kentang']);
    $advisory->recommendedProducts()->attach($product->id, ['sort_order' => 0]);

    $this->actingAs($user)
        ->get(route('advisories.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('advisories/index')
            ->has('advisories', 1)
            ->has('advisories.0.recommendedProducts', 1)
            ->where('advisories.0.recommendedProducts.0.name', 'Antracol 70 WP'),
        );
});


test('advisories page renders source references and empty recommendedProducts gracefully', function (): void {
    $user = User::factory()->create();

    CropAdvisory::factory()->create([
        'crop_name' => 'Kentang Uji',
        'problem_type' => 'Bakteri Daun',
        'source_name' => 'Balitsa Kementan',
        'source_url' => 'https://example.org/balitsa',
    ]);

    $this->actingAs($user)
        ->get(route('advisories.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('advisories/index')
            ->has('advisories', 1)
            ->where('advisories.0.cropName', 'Kentang Uji')
            ->where('advisories.0.sourceName', 'Balitsa Kementan')
            ->missing('advisories.0.isDummy')
            ->has('advisories.0.recommendedProducts', 0),
        );
});
