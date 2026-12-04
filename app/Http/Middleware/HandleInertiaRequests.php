<?php

namespace App\Http\Middleware;

use App\Enums\DebtStatus;
use App\Models\Debt;
use App\Models\Product;
use App\Models\StoreSetting;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();

        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'auth' => [
                'user' => $user,
            ],
            'store' => fn (): array => $this->resolveStoreInfo(),
            'navCounts' => fn (): ?array => $user !== null
                ? [
                    'lowStockCount' => Product::query()->lowStock()->count(),
                    'unpaidDebtCount' => Debt::query()
                        ->where('status', '!=', DebtStatus::Paid)
                        ->count(),
                ]
                : null,
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
        ];
    }

    /**
     * @return array{name: string, owner_name: string, phone: string, email: string|null, address: string, business_hours: string}
     */
    private function resolveStoreInfo(): array
    {
        $setting = StoreSetting::query()->first();

        if ($setting !== null) {
            return [
                'name' => $setting->name,
                'owner_name' => $setting->owner_name,
                'phone' => $setting->phone,
                'email' => $setting->email,
                'address' => $setting->address,
                'business_hours' => $setting->business_hours,
            ];
        }

        return [
            'name' => 'Toko Obat Tanaman Ikhsan Tani',
            'owner_name' => 'Bapak Usman Nasution',
            'phone' => '085860274675',
            'email' => 'Usmannasution141@gmail.com',
            'address' => 'Kp. Cihideung Sasak, Desa Simpang, Kec. Cikajang, Kab. Garut, Jawa Barat',
            'business_hours' => 'Senin - Minggu: 06.30 - 17.30 WIB (Buka Setiap Hari untuk Melayani Petani)',
        ];
    }
}
