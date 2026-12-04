<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Support\StorePresenter;
use Inertia\Inertia;
use Inertia\Response;

class PublicCatalogController extends Controller
{
    public function __invoke(): Response
    {
        $products = Product::query()
            ->orderBy('name')
            ->get()
            ->map(fn (Product $product): array => StorePresenter::publicProduct($product))
            ->values()
            ->all();

        return Inertia::render('catalog/public', [
            'products' => $products,
            'categories' => StorePresenter::productCategories(),
        ]);
    }
}
