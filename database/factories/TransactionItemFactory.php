<?php

namespace Database\Factories;

use App\Enums\ProductCategory;
use App\Models\Product;
use App\Models\Transaction;
use App\Models\TransactionItem;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<TransactionItem>
 */
class TransactionItemFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $unitPrice = fake()->numberBetween(20, 200) * 1000;
        $quantity = fake()->numberBetween(1, 5);
        $categories = array_map(
            fn (ProductCategory $category): string => $category->value,
            ProductCategory::cases(),
        );

        return [
            'transaction_id' => Transaction::factory(),
            'product_id' => Product::factory(),
            'product_sku' => strtoupper(fake()->bothify('PRD-???-###')),
            'product_name' => fake()->words(3, true),
            'category' => fake()->randomElement($categories),
            'unit' => 'Botol 100 ml',
            'unit_price' => $unitPrice,
            'cost_price' => (int) round($unitPrice * 0.85),
            'is_cost_price_estimated' => false,
            'quantity' => $quantity,
            'subtotal' => $unitPrice * $quantity,
        ];
    }
}
