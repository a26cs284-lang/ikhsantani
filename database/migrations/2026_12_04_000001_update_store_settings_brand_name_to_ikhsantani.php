<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        DB::table('store_settings')
            ->whereIn('name', [
                'Toko Obat Tanaman Ikhsan Tani',
                'Toko Ikhsan Tani',
                'Ikhsan Tani',
            ])
            ->update(['name' => 'IkhsanTani']);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::table('store_settings')
            ->where('name', 'IkhsanTani')
            ->update(['name' => 'Toko Obat Tanaman Ikhsan Tani']);
    }
};
