<?php

use App\Support\PostgresArray;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Tables whose created_at and updated_at columns should default to CURRENT_TIMESTAMP in PostgreSQL.
     *
     * @var array<int, string>
     */
    private const TIMESTAMP_TABLES = [
        'users',
        'store_settings',
        'products',
        'transactions',
        'transaction_items',
        'debts',
        'debt_payments',
        'crop_advisories',
        'crop_advisory_product',
    ];

    /**
     * Multi-value columns stored as PostgreSQL text[] arrays.
     *
     * @var array<string, array<int, string>>
     */
    private const ARRAY_COLUMNS = [
        'products' => ['active_ingredient', 'target_pests'],
        'crop_advisories' => ['source_name', 'source_url'],
    ];

    /**
     * Run the migrations.
     */
    public function up(): void
    {
        if (DB::getDriverName() === 'pgsql') {
            foreach (self::ARRAY_COLUMNS as $table => $columns) {
                foreach ($columns as $column) {
                    if (! Schema::hasColumn($table, $column) || $this->isPostgresArrayColumn($table, $column)) {
                        continue;
                    }

                    $this->normalizeExistingJsonArrayRows($table, $column);

                    DB::statement(<<<SQL
                        ALTER TABLE "{$table}"
                        ALTER COLUMN "{$column}" TYPE text[]
                        USING (
                            CASE
                                WHEN "{$column}" IS NULL OR btrim("{$column}") = '' THEN NULL
                                WHEN "{$column}" ~ '^\\s*\\{.*\\}\\s*$' THEN "{$column}"::text[]
                                ELSE ARRAY["{$column}"]
                            END
                        ),
                        ALTER COLUMN "{$column}" DROP NOT NULL
                    SQL);
                }
            }

            foreach (self::TIMESTAMP_TABLES as $table) {
                if (! Schema::hasTable($table)) {
                    continue;
                }

                if (Schema::hasColumn($table, 'created_at')) {
                    DB::statement(<<<SQL
                        ALTER TABLE "{$table}"
                        ALTER COLUMN "created_at" SET DEFAULT CURRENT_TIMESTAMP,
                        ALTER COLUMN "created_at" DROP NOT NULL
                    SQL);
                }

                if (Schema::hasColumn($table, 'updated_at')) {
                    DB::statement(<<<SQL
                        ALTER TABLE "{$table}"
                        ALTER COLUMN "updated_at" SET DEFAULT CURRENT_TIMESTAMP,
                        ALTER COLUMN "updated_at" DROP NOT NULL
                    SQL);
                }
            }
        }

        // Align legacy category spacing with official DS dataset ("Pupuk Kimia/NPK").
        DB::table('products')
            ->where('category', 'Pupuk Kimia / NPK')
            ->update(['category' => 'Pupuk Kimia/NPK']);

        DB::table('transaction_items')
            ->where('category', 'Pupuk Kimia / NPK')
            ->update(['category' => 'Pupuk Kimia/NPK']);

        Schema::table('transaction_items', function (Blueprint $table): void {
            $table->index('transaction_id', 'idx_transaction_items_transaction_id');
            $table->index('product_id', 'idx_transaction_items_product_id');
        });

        Schema::table('debts', function (Blueprint $table): void {
            $table->index('transaction_id', 'idx_debts_transaction_id');
            $table->index(['status', 'due_date'], 'idx_debts_status_due_date');
        });

        Schema::table('debt_payments', function (Blueprint $table): void {
            $table->index('debt_id', 'idx_debt_payments_debt_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('debt_payments', function (Blueprint $table): void {
            $table->dropIndex('idx_debt_payments_debt_id');
        });

        Schema::table('debts', function (Blueprint $table): void {
            $table->dropIndex('idx_debts_status_due_date');
            $table->dropIndex('idx_debts_transaction_id');
        });

        Schema::table('transaction_items', function (Blueprint $table): void {
            $table->dropIndex('idx_transaction_items_product_id');
            $table->dropIndex('idx_transaction_items_transaction_id');
        });

        if (DB::getDriverName() === 'pgsql') {
            foreach (self::TIMESTAMP_TABLES as $table) {
                if (! Schema::hasTable($table)) {
                    continue;
                }

                if (Schema::hasColumn($table, 'created_at')) {
                    DB::statement(<<<SQL
                        ALTER TABLE "{$table}"
                        ALTER COLUMN "created_at" DROP DEFAULT
                    SQL);
                }

                if (Schema::hasColumn($table, 'updated_at')) {
                    DB::statement(<<<SQL
                        ALTER TABLE "{$table}"
                        ALTER COLUMN "updated_at" DROP DEFAULT
                    SQL);
                }
            }

            foreach (self::ARRAY_COLUMNS as $table => $columns) {
                foreach ($columns as $column) {
                    if (! Schema::hasColumn($table, $column)) {
                        continue;
                    }

                    DB::statement(<<<SQL
                        ALTER TABLE "{$table}"
                        ALTER COLUMN "{$column}" TYPE text
                        USING ("{$column}"::text)
                    SQL);
                }
            }
        }
    }

    private function isPostgresArrayColumn(string $table, string $column): bool
    {
        $row = DB::selectOne(
            'SELECT data_type FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = ? AND column_name = ?',
            [$table, $column],
        );

        return is_object($row) && isset($row->data_type) && $row->data_type === 'ARRAY';
    }

    private function normalizeExistingJsonArrayRows(string $table, string $column): void
    {
        $rows = DB::table($table)
            ->whereNotNull($column)
            ->where($column, 'like', '[%')
            ->get(['id', $column]);

        foreach ($rows as $row) {
            $raw = $row->{$column} ?? null;
            if (! is_string($raw)) {
                continue;
            }

            $parsed = PostgresArray::parse($raw);
            $literal = $parsed === null ? null : PostgresArray::toLiteral($parsed);

            DB::table($table)
                ->where('id', $row->id)
                ->update([$column => $literal]);
        }
    }
};
