<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CropAdvisory;
use App\Models\Product;
use App\Models\StoreSetting;
use Illuminate\Http\JsonResponse;

class AiCatalogController extends Controller
{
    /**
     * Return read-only store product catalog and advisory references for the Python FastAPI AI service.
     */
    public function __invoke(): JsonResponse
    {
        $products = Product::query()
            ->orderBy('id')
            ->get()
            ->map(fn (Product $product): array => [
                'id' => $product->id,
                'sku' => $product->sku,
                'name' => $product->name,
                'category' => $product->category,
                'unit' => $product->unit,
                'selling_price' => $product->selling_price,
                'stock' => $product->stock,
                'min_stock' => $product->min_stock,
                'active_ingredient' => $product->active_ingredient,
                'target_pests' => $product->target_pests,
                'product_info_source' => $product->product_info_source,
            ])
            ->values()
            ->all();

        $advisories = CropAdvisory::query()
            ->with('recommendedProducts')
            ->orderBy('id')
            ->get()
            ->map(fn (CropAdvisory $advisory): array => [
                'id' => $advisory->id,
                'crop_name' => $advisory->crop_name,
                'problem_name' => $advisory->problem_name,
                'problem_type' => $advisory->problem_type,
                'symptoms' => $advisory->symptoms,
                'preventive_advice' => $advisory->preventive_advice,
                'source_name' => $advisory->source_name,
                'source_url' => $advisory->source_url,
                'recommended_product_ids' => $advisory->recommendedProducts
                    ->pluck('id')
                    ->values()
                    ->all(),
            ])
            ->values()
            ->all();

        $storeName = StoreSetting::query()->value('name');

        return response()->json([
            'meta' => [
                'generated_at' => now()->toIso8601String(),
                'store_name' => is_string($storeName) && $storeName !== '' ? $storeName : 'IkhsanTani',
                'counts' => [
                    'products' => count($products),
                    'advisories' => count($advisories),
                ],
            ],
            'products' => $products,
            'advisories' => $advisories,
        ]);
    }
}
