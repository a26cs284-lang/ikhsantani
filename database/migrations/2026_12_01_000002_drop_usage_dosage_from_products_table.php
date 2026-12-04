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
        if (Schema::hasColumn('products', 'usage_dosage')) {
            Schema::table('products', function (Blueprint $table) {
                $table->dropColumn('usage_dosage');
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (! Schema::hasColumn('products', 'usage_dosage')) {
            Schema::table('products', function (Blueprint $table) {
                $table->text('usage_dosage')->nullable()->after('target_pests');
            });
        }
    }
};
