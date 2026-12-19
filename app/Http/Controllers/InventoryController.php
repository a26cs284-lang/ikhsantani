<?php

namespace App\Http\Controllers;

use App\Concerns\ProductValidationRules;
use App\Http\Requests\Inventory\AdjustProductStockRequest;
use App\Http\Requests\Inventory\StoreProductRequest;
use App\Http\Requests\Inventory\UpdateProductRequest;
use App\Models\Product;
use App\Support\PostgresArray;
use App\Support\StorePresenter;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class InventoryController extends Controller
{
    public function index(Request $request): Response
    {
        $products = Product::query()
            ->orderBy('name')
            ->get()
            ->map(fn (Product $product): array => StorePresenter::adminProduct($product))
            ->values()
            ->all();

        return Inertia::render('inventory/index', [
            'products' => $products,
            'categories' => StorePresenter::productCategories(),
            'initialLowStockOnly' => $request->boolean('low_stock'),
        ]);
    }

    public function store(StoreProductRequest $request): RedirectResponse
    {
        Product::query()->create(
            ProductValidationRules::normalizeProductAttributes($request->validated()),
        );

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Produk berhasil ditambahkan ke inventaris.',
        ]);

        return back();
    }

    public function update(UpdateProductRequest $request, Product $product): RedirectResponse
    {
        $product->update(
            ProductValidationRules::normalizeProductAttributes($request->validated()),
        );

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Perubahan data produk berhasil disimpan.',
        ]);

        return back();
    }

    public function adjustStock(AdjustProductStockRequest $request, Product $product): RedirectResponse
    {
        $delta = (int) $request->integer('delta');

        DB::transaction(function () use ($product, $delta): void {
            $lockedProduct = Product::query()
                ->whereKey($product->id)
                ->lockForUpdate()
                ->firstOrFail();

            $lockedProduct->update([
                'stock' => max(0, $lockedProduct->stock + $delta),
                'last_updated_at' => now()->toDateString(),
            ]);
        });

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Stok fisik produk berhasil diperbarui.',
        ]);

        return back();
    }

    public function destroy(Product $product): RedirectResponse
    {
        $product->delete();

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Produk berhasil dihapus dari inventaris.',
        ]);

        return back();
    }

    public function export(): StreamedResponse
    {
        $filename = 'Daftar_Stok_IkhsanTani_'.now()->format('Y-m-d').'.csv';
        $products = Product::query()->orderBy('name')->get();

        return response()->streamDownload(function () use ($products): void {
            $handle = fopen('php://output', 'w');
            if ($handle === false) {
                return;
            }

            fwrite($handle, "\xEF\xBB\xBF");
            fputcsv($handle, [
                'SKU',
                'Nama Produk',
                'Kategori',
                'Satuan',
                'Harga Modal',
                'Modal Estimasi',
                'Harga Jual',
                'Stok',
                'Stok Min',
                'Bahan Aktif',
                'Sasaran Hama / Penyakit',
                'Sumber Info',
            ]);

            foreach ($products as $product) {
                fputcsv($handle, [
                    $product->sku,
                    $product->name,
                    $product->category,
                    $product->unit,
                    $product->cost_price ?? '',
                    $product->is_cost_price_estimated ? 'Ya' : 'Tidak',
                    $product->selling_price,
                    $product->stock,
                    $product->min_stock,
                    PostgresArray::toDisplayString($product->active_ingredient) ?? '',
                    PostgresArray::toDisplayString($product->target_pests) ?? '',
                    $product->product_info_source ?? '',
                ]);
            }

            fclose($handle);
        }, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }
}
