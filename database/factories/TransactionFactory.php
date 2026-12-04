<?php

namespace Database\Factories;

use App\Enums\PaymentMethod;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Transaction>
 */
class TransactionFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $total = fake()->numberBetween(50, 900) * 1000;

        return [
            'invoice_number' => 'IKT-'.now()->format('Ymd').'-'.fake()->unique()->numerify('###'),
            'transaction_date' => now(),
            'user_id' => User::factory(),
            'cashier_name' => 'Bapak Usman Nasution',
            'customer_name' => fake()->name(),
            'customer_phone' => fake()->numerify('08##########'),
            'customer_village' => 'Desa Simpang, Cikajang',
            'total_amount' => $total,
            'payment_method' => PaymentMethod::Cash,
            'amount_paid' => $total,
            'debt_amount' => 0,
            'due_date' => null,
            'notes' => null,
        ];
    }
}
