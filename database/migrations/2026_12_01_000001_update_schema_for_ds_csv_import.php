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
        Schema::table('products', function (Blueprint $table) {
            $table->unsignedBigInteger('cost_price')->nullable()->change();
            $table->text('active_ingredient')->nullable()->change();
            $table->text('target_pests')->nullable()->change();
            $table->text('usage_dosage')->nullable()->change();
            $table->string('location_bin')->nullable()->change();

            $table->text('product_info_source')->nullable()->after('usage_dosage');
            $table->boolean('is_dummy')->default(false)->index()->after('last_updated_at');
            $table->boolean('is_stock_dummy')->default(false)->after('is_dummy');
            $table->boolean('is_cost_price_estimated')->default(false)->after('is_stock_dummy');
        });

        Schema::table('transactions', function (Blueprint $table) {
            $table->boolean('is_dummy')->default(false)->index()->after('notes');
        });

        Schema::table('transaction_items', function (Blueprint $table) {
            $table->unsignedBigInteger('cost_price')->nullable()->change();
            $table->boolean('is_cost_price_estimated')->default(false)->after('cost_price');
            $table->boolean('is_dummy')->default(false)->index()->after('subtotal');
        });

        Schema::table('debts', function (Blueprint $table) {
            $table->string('crop_type')->nullable()->change();
            $table->date('due_date')->nullable()->change();
            $table->boolean('is_dummy')->default(false)->index()->after('notes');
        });

        Schema::table('debt_payments', function (Blueprint $table) {
            $table->boolean('is_dummy')->default(false)->index()->after('recorded_by');
        });

        Schema::table('crop_advisories', function (Blueprint $table) {
            $table->text('source_name')->nullable()->after('preventive_advice');
            $table->text('source_url')->nullable()->after('source_name');
            $table->boolean('is_dummy')->default(false)->index()->after('source_url');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('crop_advisories', function (Blueprint $table) {
            $table->dropIndex(['is_dummy']);
            $table->dropColumn(['source_name', 'source_url', 'is_dummy']);
        });

        Schema::table('debt_payments', function (Blueprint $table) {
            $table->dropIndex(['is_dummy']);
            $table->dropColumn(['is_dummy']);
        });

        Schema::table('debts', function (Blueprint $table) {
            $table->dropIndex(['is_dummy']);
            $table->dropColumn(['is_dummy']);
            $table->string('crop_type')->nullable(false)->change();
            $table->date('due_date')->nullable(false)->change();
        });

        Schema::table('transaction_items', function (Blueprint $table) {
            $table->dropIndex(['is_dummy']);
            $table->dropColumn(['is_cost_price_estimated', 'is_dummy']);
            $table->unsignedBigInteger('cost_price')->nullable(false)->change();
        });

        Schema::table('transactions', function (Blueprint $table) {
            $table->dropIndex(['is_dummy']);
            $table->dropColumn(['is_dummy']);
        });

        Schema::table('products', function (Blueprint $table) {
            $table->dropIndex(['is_dummy']);
            $table->dropColumn([
                'product_info_source',
                'is_dummy',
                'is_stock_dummy',
                'is_cost_price_estimated',
            ]);
            $table->unsignedBigInteger('cost_price')->nullable(false)->change();
            $table->string('active_ingredient')->nullable(false)->change();
            $table->text('target_pests')->nullable(false)->change();
            $table->text('usage_dosage')->nullable(false)->change();
            $table->string('location_bin')->nullable(false)->change();
        });
    }
};
