<?php

namespace Database\Factories;

use App\Enums\ProductCategory;
use App\Models\Product;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Product>
 */
class ProductFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $costPrice = fake()->numberBetween(15, 500) * 1000;
        $categories = array_map(
            fn (ProductCategory $category): string => $category->value,
            ProductCategory::cases(),
        );

        return [
            'sku' => strtoupper(fake()->unique()->bothify('PRD-???-###')),
            'name' => fake()->words(3, true),
            'category' => fake()->randomElement($categories),
            'unit' => fake()->randomElement(['Bungkus 500 gr', 'Botol 100 ml', 'Zak 50 kg']),
            'cost_price' => $costPrice,
            'selling_price' => (int) round($costPrice * 1.15),
            'stock' => fake()->numberBetween(5, 40),
            'min_stock' => 8,
            'active_ingredient' => [fake()->words(2, true)],
            'target_pests' => [fake()->words(3, true)],
            'product_info_source' => null,
            'last_updated_at' => now()->toDateString(),
            'is_cost_price_estimated' => false,
        ];
    }
}
