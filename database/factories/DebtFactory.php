<?php

namespace Database\Factories;

use App\Enums\DebtStatus;
use App\Models\Debt;
use App\Models\Transaction;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Debt>
 */
class DebtFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $total = fake()->numberBetween(200, 1000) * 1000;

        return [
            'transaction_id' => Transaction::factory(),
            'invoice_number' => 'IKT-'.now()->format('Ymd').'-'.fake()->unique()->numerify('###'),
            'debt_date' => now()->toDateString(),
            'customer_name' => fake()->name(),
            'customer_phone' => fake()->numerify('08##########'),
            'customer_village' => 'Kp. Cihideung Sasak, Cikajang',
            'crop_type' => 'Petani Kentang Cikajang',
            'total_amount' => $total,
            'paid_amount' => 0,
            'remaining_amount' => $total,
            'due_date' => now()->addDays(30)->toDateString(),
            'status' => DebtStatus::Unpaid,
            'notes' => null,
        ];
    }
}
