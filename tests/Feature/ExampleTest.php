<?php

use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('root url shows login screen for guests and redirects authenticated users to dashboard', function () {
    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('auth/login')
            ->where('name', 'IkhsanTani'),
        );

    $user = User::factory()->create();

    $this->actingAs($user)
        ->get(route('home'))
        ->assertRedirect(route('dashboard'));
});
