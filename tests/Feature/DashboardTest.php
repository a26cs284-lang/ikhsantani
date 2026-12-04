<?php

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
            ->has('upcomingDebts', 2),
        );
});
