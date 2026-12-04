<?php

namespace App\Concerns;

use App\Models\Product;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Unique;

trait ProductValidationRules
{
    /**
     * Get the validation rules used to validate products.
     *
     * @return array<string, array<int, Unique|ValidationRule|array<mixed>|string>>
     */
    protected function productRules(?int $productId = null): array
    {
        return [
            'sku' => [
                'required',
                'string',
                'max:255',
                $productId === null
                    ? Rule::unique(Product::class, 'sku')
                    : Rule::unique(Product::class, 'sku')->ignore($productId),
            ],
            'name' => ['required', 'string', 'max:255'],
            'category' => ['required', 'string', 'max:255'],
            'unit' => ['required', 'string', 'max:255'],
            'cost_price' => ['nullable', 'integer', 'min:0'],
            'selling_price' => ['required', 'integer', 'min:0'],
            'stock' => ['required', 'integer', 'min:0'],
            'min_stock' => ['required', 'integer', 'min:0'],
            'active_ingredient' => ['nullable', 'string'],
            'target_pests' => ['nullable', 'string'],
            'product_info_source' => ['nullable', 'string'],
            'is_cost_price_estimated' => ['sometimes', 'boolean'],
        ];
    }

    /**
     * Normalize optional text fields to null and set defaults on product attributes.
     *
     * @param  array<string, mixed>  $attributes
     * @return array<string, mixed>
     */
    public static function normalizeProductAttributes(array $attributes): array
    {
        if (isset($attributes['category']) && is_string($attributes['category'])) {
            $attributes['category'] = trim($attributes['category']);
        }

        foreach (['active_ingredient', 'target_pests', 'product_info_source'] as $field) {
            $value = $attributes[$field] ?? null;
            $trimmed = is_string($value) ? trim($value) : null;
            $attributes[$field] = ($trimmed === null || $trimmed === '') ? null : $trimmed;
        }

        $attributes['is_cost_price_estimated'] = (bool) ($attributes['is_cost_price_estimated'] ?? false);
        $attributes['last_updated_at'] = now()->toDateString();

        return $attributes;
    }
}
