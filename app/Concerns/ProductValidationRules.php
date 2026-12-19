<?php

namespace App\Concerns;

use App\Models\Product;
use App\Support\PostgresArray;
use Closure;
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
            'active_ingredient' => ['nullable', self::stringOrStringListRule()],
            'target_pests' => ['nullable', self::stringOrStringListRule()],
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
            $trimmedCategory = trim($attributes['category']);
            $attributes['category'] = $trimmedCategory === 'Pupuk Kimia / NPK'
                ? 'Pupuk Kimia/NPK'
                : $trimmedCategory;
        }

        foreach (['active_ingredient', 'target_pests'] as $arrayField) {
            $attributes[$arrayField] = PostgresArray::fromInput($attributes[$arrayField] ?? null);
        }

        $source = $attributes['product_info_source'] ?? null;
        $trimmedSource = is_string($source) ? trim($source) : null;
        $attributes['product_info_source'] = ($trimmedSource === null || $trimmedSource === '') ? null : $trimmedSource;

        $attributes['is_cost_price_estimated'] = (bool) ($attributes['is_cost_price_estimated'] ?? false);
        $attributes['last_updated_at'] = now()->toDateString();

        return $attributes;
    }

    private static function stringOrStringListRule(): ValidationRule
    {
        return new class implements ValidationRule
        {
            public function validate(string $attribute, mixed $value, Closure $fail): void
            {
                if ($value === null || is_string($value)) {
                    return;
                }

                if (! is_array($value)) {
                    $fail("The {$attribute} field must be a string or list of strings.");

                    return;
                }

                foreach ($value as $item) {
                    if ($item !== null && ! is_string($item)) {
                        $fail("Each item in {$attribute} must be a string.");

                        return;
                    }
                }
            }
        };
    }
}
