<?php

namespace App\Models;

use Database\Factories\CropAdvisoryFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $crop_name
 * @property string $problem_name
 * @property string $problem_type
 * @property string $symptoms
 * @property string $preventive_advice
 * @property string|null $source_name
 * @property string|null $source_url
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'crop_name',
    'problem_name',
    'problem_type',
    'symptoms',
    'preventive_advice',
    'source_name',
    'source_url',
])]
class CropAdvisory extends Model
{
    /** @use HasFactory<CropAdvisoryFactory> */
    use HasFactory;

    /**
     * @return BelongsToMany<Product, $this>
     */
    public function recommendedProducts(): BelongsToMany
    {
        return $this->belongsToMany(Product::class, 'crop_advisory_product')
            ->withPivot('sort_order')
            ->orderByPivot('sort_order')
            ->withTimestamps();
    }
}
