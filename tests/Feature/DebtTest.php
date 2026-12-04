<?php

use App\Enums\DebtPaymentMethod;
use App\Enums\DebtStatus;
use App\Models\Debt;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('guests cannot access debt book', function () {
    $this->get(route('debts.index'))->assertRedirect(route('login'));
});

test('authenticated user can view debts and record partial and full payments', function () {
    $user = User::factory()->create();
    $debt = Debt::factory()->create([
        'total_amount' => 500000,
        'paid_amount' => 0,
        'remaining_amount' => 500000,
        'status' => DebtStatus::Unpaid,
    ]);

    $this->actingAs($user)
        ->get(route('debts.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('debts/index')
            ->has('debts', 1)
            ->where('summary.totalOutstanding', 500000),
        );

    $this->actingAs($user)
        ->post(route('debts.payments.store', $debt), [
            'amount' => 200000,
            'payment_method' => DebtPaymentMethod::Cash->value,
            'note' => 'Cicilan pertama',
        ])
        ->assertRedirect();

    $debt->refresh();
    expect($debt->paid_amount)->toBe(200000)
        ->and($debt->remaining_amount)->toBe(300000)
        ->and($debt->status)->toBe(DebtStatus::Partial);

    $this->actingAs($user)
        ->from(route('debts.index'))
        ->post(route('debts.payments.store', $debt), [
            'amount' => 400000,
            'payment_method' => DebtPaymentMethod::Transfer->value,
        ])
        ->assertSessionHasErrors('amount');

    $this->actingAs($user)
        ->post(route('debts.payments.store', $debt), [
            'amount' => 300000,
            'payment_method' => DebtPaymentMethod::Transfer->value,
            'note' => 'Pelunasan',
        ])
        ->assertRedirect();

    $debt->refresh();
    expect($debt->remaining_amount)->toBe(0)
        ->and($debt->status)->toBe(DebtStatus::Paid)
        ->and($debt->payments)->toHaveCount(2);
});


test('debts page supports nullable crop_type and due_date', function (): void {
    $user = \App\Models\User::factory()->create();
    $debt = \App\Models\Debt::factory()->create([
        'crop_type' => null,
        'due_date' => null,
        'total_amount' => 100000,
        'paid_amount' => 0,
        'remaining_amount' => 100000,
        'status' => \App\Enums\DebtStatus::Unpaid,
    ]);

    $payment = app(\App\Actions\Debt\RecordDebtPaymentAction::class)->handle($debt, $user, [
        'amount' => 40000,
        'payment_method' => 'cash',
        'note' => 'Cicilan uji',
    ]);

    expect($payment->amount)->toBe(40000)
        ->and($debt->refresh()->remaining_amount)->toBe(60000);

    $this->actingAs($user)
        ->get('/debts')
        ->assertOk()
        ->assertInertia(fn (\Inertia\Testing\AssertableInertia $page) => $page
            ->component('debts/index')
            ->where('debts.0.cropType', null)
            ->where('debts.0.dueDate', null)
            ->missing('debts.0.isDummy')
        );
});
