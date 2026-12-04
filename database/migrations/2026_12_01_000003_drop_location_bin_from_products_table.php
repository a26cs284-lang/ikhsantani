<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        if (Schema::hasColumn('products', 'location_bin')) {
            Schema::table('products', function (Blueprint $table) {
                $table->dropColumn('location_bin');
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (! Schema::hasColumn('products', 'location_bin')) {
            Schema::table('products', function (Blueprint $table) {
                $table->string('location_bin')->nullable()->after('product_info_source');
            });
        }
    }
};
