<?php

namespace App\Models;

use App\Casts\PostgresTextArrayCast;
use Database\Factories\ProductFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $sku
 * @property string $name
 * @property string $category
 * @property string $unit
 * @property int|null $cost_price
 * @property int $selling_price
 * @property int $stock
 * @property int $min_stock
 * @property list<string>|null $active_ingredient
 * @property list<string>|null $target_pests
 * @property string|null $product_info_source
 * @property Carbon|null $last_updated_at
 * @property bool $is_cost_price_estimated
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property Carbon|null $deleted_at
 */
#[Fillable([
    'sku',
    'name',
    'category',
    'unit',
    'cost_price',
    'selling_price',
    'stock',
    'min_stock',
    'active_ingredient',
    'target_pests',
    'product_info_source',
    'last_updated_at',
    'is_cost_price_estimated',
])]
class Product extends Model
{
    /** @use HasFactory<ProductFactory> */
    use HasFactory, SoftDeletes;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'cost_price' => 'integer',
            'selling_price' => 'integer',
            'stock' => 'integer',
            'min_stock' => 'integer',
            'last_updated_at' => 'date',
            'active_ingredient' => PostgresTextArrayCast::class,
            'target_pests' => PostgresTextArrayCast::class,
            'is_cost_price_estimated' => 'boolean',
        ];
    }

    /**
     * @return HasMany<TransactionItem, $this>
     */
    public function transactionItems(): HasMany
    {
        return $this->hasMany(TransactionItem::class);
    }

    /**
     * @return BelongsToMany<CropAdvisory, $this>
     */
    public function cropAdvisories(): BelongsToMany
    {
        return $this->belongsToMany(CropAdvisory::class, 'crop_advisory_product')
            ->withPivot('sort_order')
            ->withTimestamps();
    }

    /**
     * @param  Builder<Product>  $query
     * @return Builder<Product>
     */
    public function scopeLowStock(Builder $query): Builder
    {
        return $query->whereColumn('stock', '<=', 'min_stock');
    }

    public function isLowStock(): bool
    {
        return $this->stock <= $this->min_stock;
    }
}
