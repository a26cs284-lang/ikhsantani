<?php

namespace App\Console\Commands;

use App\Enums\DebtPaymentMethod;
use App\Enums\DebtStatus;
use App\Enums\PaymentMethod;
use App\Support\PostgresArray;
use BackedEnum;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;
use InvalidArgumentException;

class ImportStoreCsvCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'app:import-csv
                            {path : Path to directory containing per-table CSV files}
                            {--fresh : Clear existing domain tables before importing}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Import IkhsanTani CSV datasets per table with validation and PostgreSQL sequence reset';

    /**
     * Ordered list of tables respecting foreign key dependencies.
     *
     * @var array<int, string>
     */
    private const TABLE_ORDER = [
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
     * Integer columns per table.
     *
     * @var array<string, array<int, string>>
     */
    private const INTEGER_COLUMNS = [
        'users' => ['id'],
        'store_settings' => ['id'],
        'products' => ['id', 'cost_price', 'selling_price', 'stock', 'min_stock'],
        'transactions' => ['id', 'user_id', 'total_amount', 'amount_paid', 'debt_amount'],
        'transaction_items' => ['id', 'transaction_id', 'product_id', 'unit_price', 'cost_price', 'quantity', 'subtotal'],
        'debts' => ['id', 'transaction_id', 'total_amount', 'paid_amount', 'remaining_amount'],
        'debt_payments' => ['id', 'debt_id', 'amount', 'recorded_by'],
        'crop_advisories' => ['id'],
        'crop_advisory_product' => ['id', 'crop_advisory_id', 'product_id', 'sort_order'],
    ];

    /**
     * Boolean columns per table.
     *
     * @var array<string, array<int, string>>
     */
    private const BOOLEAN_COLUMNS = [
        'products' => ['is_cost_price_estimated'],
        'transaction_items' => ['is_cost_price_estimated'],
    ];

    /**
     * Columns stored as PostgreSQL text[] literals.
     *
     * @var array<string, array<int, string>>
     */
    private const POSTGRES_ARRAY_COLUMNS = [
        'products' => ['active_ingredient', 'target_pests'],
        'crop_advisories' => ['source_name', 'source_url'],
    ];

    /**
     * Strict workflow enum columns per table.
     *
     * @var array<string, array<string, class-string<BackedEnum>>>
     */
    private const ENUM_COLUMNS = [
        'transactions' => ['payment_method' => PaymentMethod::class],
        'debts' => ['status' => DebtStatus::class],
        'debt_payments' => ['payment_method' => DebtPaymentMethod::class],
    ];

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $directory = rtrim((string) $this->argument('path'), '/\\');

        if (! is_dir($directory)) {
            $this->error("Directory not found: {$directory}");

            return self::FAILURE;
        }

        $filesToImport = [];
        foreach (self::TABLE_ORDER as $table) {
            $csvPath = $directory.DIRECTORY_SEPARATOR.$table.'.csv';
            if (is_file($csvPath)) {
                $filesToImport[$table] = $csvPath;
            }
        }

        if ($filesToImport === []) {
            $this->error("No matching CSV files found in {$directory}");

            return self::FAILURE;
        }

        try {
            DB::transaction(function () use ($filesToImport): void {
                if ((bool) $this->option('fresh')) {
                    $this->clearTables($filesToImport);
                }

                $now = now()->toDateTimeString();

                foreach ($filesToImport as $table => $csvPath) {
                    $rows = $this->parseCsvFile($table, $csvPath, $now);

                    foreach ($rows as $row) {
                        if (array_key_exists('id', $row) && $row['id'] !== null) {
                            $id = $row['id'];
                            unset($row['id']);
                            DB::table($table)->updateOrInsert(['id' => $id], $row);
                        } else {
                            DB::table($table)->insert($row);
                        }
                    }

                    $this->resetSequence($table);
                    $this->info("Imported {$table}: ".count($rows).' rows');
                }
            });
        } catch (InvalidArgumentException $e) {
            $this->error($e->getMessage());

            return self::FAILURE;
        }

        $this->info('CSV import completed successfully.');

        return self::SUCCESS;
    }

    /**
     * @param  array<string, string>  $filesToImport
     */
    private function clearTables(array $filesToImport): void
    {
        foreach (array_reverse(self::TABLE_ORDER) as $table) {
            if (in_array($table, ['users', 'store_settings'], true) && ! isset($filesToImport[$table])) {
                continue;
            }

            if (Schema::hasTable($table)) {
                DB::table($table)->delete();
            }
        }
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function parseCsvFile(string $table, string $csvPath, string $fallbackTimestamp): array
    {
        $handle = fopen($csvPath, 'rb');
        if ($handle === false) {
            throw new InvalidArgumentException("Unable to open CSV file: {$csvPath}");
        }

        try {
            $rawHeaders = fgetcsv($handle);
            if ($rawHeaders === false) {
                return [];
            }

            $headers = array_map(function (mixed $header, int $index): string {
                $text = is_string($header) ? $header : '';
                if ($index === 0) {
                    $text = preg_replace('/^\xEF\xBB\xBF/', '', $text) ?? $text;
                }

                return trim($text);
            }, $rawHeaders, array_keys($rawHeaders));

            $tableColumns = Schema::getColumnListing($table);
            foreach ($headers as $header) {
                if ($header === '' || ! in_array($header, $tableColumns, true)) {
                    throw new InvalidArgumentException("Unknown column '{$header}' in {$table}.csv");
                }
            }

            $rows = [];
            $lineNumber = 1;

            while (($values = fgetcsv($handle)) !== false) {
                $lineNumber++;

                if ($values === [null] || $values === ['']) {
                    continue;
                }

                if (count($values) !== count($headers)) {
                    throw new InvalidArgumentException(
                        "Column count mismatch in {$table}.csv at line {$lineNumber}",
                    );
                }

                $row = [];
                foreach ($headers as $index => $column) {
                    $raw = $values[$index];
                    $row[$column] = $this->castValue($table, $column, $raw, $lineNumber);
                }

                if ($table === 'users' && isset($row['password']) && is_string($row['password'])) {
                    if (! str_starts_with($row['password'], '$2y$') && ! str_starts_with($row['password'], '$argon')) {
                        $row['password'] = Hash::make($row['password']);
                    }
                }

                if (in_array('created_at', $tableColumns, true) && (! array_key_exists('created_at', $row) || $row['created_at'] === null)) {
                    $row['created_at'] = $fallbackTimestamp;
                }

                if (in_array('updated_at', $tableColumns, true) && (! array_key_exists('updated_at', $row) || $row['updated_at'] === null)) {
                    $row['updated_at'] = $fallbackTimestamp;
                }

                $rows[] = $row;
            }

            return $rows;
        } finally {
            fclose($handle);
        }
    }

    private function castValue(string $table, string $column, mixed $raw, int $lineNumber): mixed
    {
        $trimmed = is_string($raw) ? trim($raw) : '';

        if ($trimmed === '' || strtoupper($trimmed) === 'NULL') {
            return null;
        }

        if (in_array($column, self::INTEGER_COLUMNS[$table] ?? [], true)) {
            if (! preg_match('/^-?\d+$/', $trimmed)) {
                throw new InvalidArgumentException(
                    "Invalid integer value '{$trimmed}' for {$table}.{$column} at line {$lineNumber}",
                );
            }

            return (int) $trimmed;
        }

        if (in_array($column, self::BOOLEAN_COLUMNS[$table] ?? [], true)) {
            $lower = strtolower($trimmed);
            if (in_array($lower, ['true', '1', 'yes', 'ya'], true)) {
                return true;
            }
            if (in_array($lower, ['false', '0', 'no', 'tidak'], true)) {
                return false;
            }

            throw new InvalidArgumentException(
                "Invalid boolean value '{$trimmed}' for {$table}.{$column} at line {$lineNumber}",
            );
        }

        if (in_array($column, self::POSTGRES_ARRAY_COLUMNS[$table] ?? [], true)) {
            $parsed = PostgresArray::fromInput($trimmed, strictLiteral: true);

            return $parsed === null ? null : PostgresArray::toLiteral($parsed);
        }

        $enumClass = self::ENUM_COLUMNS[$table][$column] ?? null;
        if ($enumClass !== null) {
            if ($enumClass::tryFrom($trimmed) === null) {
                $allowed = implode(', ', array_map(fn (BackedEnum $case): string => (string) $case->value, $enumClass::cases()));

                throw new InvalidArgumentException(
                    "Invalid value '{$trimmed}' for {$table}.{$column} at line {$lineNumber}. Allowed: {$allowed}",
                );
            }
        }

        return $trimmed;
    }

    private function resetSequence(string $table): void
    {
        if (DB::getDriverName() !== 'pgsql') {
            return;
        }

        if (! Schema::hasColumn($table, 'id')) {
            return;
        }

        $maxId = DB::table($table)->max('id');
        if ($maxId === null) {
            DB::statement(
                "SELECT setval(pg_get_serial_sequence(?, 'id'), 1, false)",
                [$table],
            );

            return;
        }

        DB::statement(
            "SELECT setval(pg_get_serial_sequence(?, 'id'), ?, true)",
            [$table, (int) $maxId],
        );
    }
}
