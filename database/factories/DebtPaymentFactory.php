<?php

namespace Database\Factories;

use App\Enums\DebtPaymentMethod;
use App\Models\Debt;
use App\Models\DebtPayment;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<DebtPayment>
 */
class DebtPaymentFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'debt_id' => Debt::factory(),
            'payment_date' => now()->toDateString(),
            'amount' => fake()->numberBetween(50, 300) * 1000,
            'payment_method' => DebtPaymentMethod::Cash,
            'note' => 'Pembayaran cicilan bon petani',
            'recorded_by' => null,
        ];
    }
}
