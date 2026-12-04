<?php

namespace Database\Factories;

use App\Models\StoreSetting;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<StoreSetting>
 */
class StoreSettingFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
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
