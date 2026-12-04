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
        foreach ([
            'crop_advisories',
            'debt_payments',
            'debts',
            'transaction_items',
            'transactions',
            'products',
        ] as $tableName) {
            if (Schema::hasColumn($tableName, 'is_dummy')) {
                Schema::table($tableName, function (Blueprint $table) {
                    $table->dropIndex(['is_dummy']);
                });

                Schema::table($tableName, function (Blueprint $table) {
                    $table->dropColumn('is_dummy');
                });
            }
        }

        if (Schema::hasColumn('products', 'is_stock_dummy')) {
            Schema::table('products', function (Blueprint $table) {
                $table->dropColumn('is_stock_dummy');
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('products', function (Blueprint $table) {
            if (! Schema::hasColumn('products', 'is_dummy')) {
                $table->boolean('is_dummy')->default(false)->index()->after('last_updated_at');
            }
            if (! Schema::hasColumn('products', 'is_stock_dummy')) {
                $table->boolean('is_stock_dummy')->default(false)->after('is_dummy');
            }
        });

        Schema::table('transactions', function (Blueprint $table) {
            if (! Schema::hasColumn('transactions', 'is_dummy')) {
                $table->boolean('is_dummy')->default(false)->index()->after('notes');
            }
        });

        Schema::table('transaction_items', function (Blueprint $table) {
            if (! Schema::hasColumn('transaction_items', 'is_dummy')) {
                $table->boolean('is_dummy')->default(false)->index()->after('subtotal');
            }
        });

        Schema::table('debts', function (Blueprint $table) {
            if (! Schema::hasColumn('debts', 'is_dummy')) {
                $table->boolean('is_dummy')->default(false)->index()->after('notes');
            }
        });

        Schema::table('debt_payments', function (Blueprint $table) {
            if (! Schema::hasColumn('debt_payments', 'is_dummy')) {
                $table->boolean('is_dummy')->default(false)->index()->after('recorded_by');
            }
        });

        Schema::table('crop_advisories', function (Blueprint $table) {
            if (! Schema::hasColumn('crop_advisories', 'is_dummy')) {
                $table->boolean('is_dummy')->default(false)->index()->after('source_url');
            }
        });
    }
};
