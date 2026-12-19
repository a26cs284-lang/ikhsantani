<?php

namespace App\Casts;

use App\Support\PostgresArray;
use Illuminate\Contracts\Database\Eloquent\CastsAttributes;
use Illuminate\Database\Eloquent\Model;

/**
 * @implements CastsAttributes<list<string>|null, list<string>|string|null>
 */
class PostgresTextArrayCast implements CastsAttributes
{
    /**
     * Cast the stored PostgreSQL array literal (or JSON/string fallback) into a PHP string list.
     *
     * @param  array<string, mixed>  $attributes
     * @return list<string>|null
     */
    public function get(Model $model, string $key, mixed $value, array $attributes): ?array
    {
        return PostgresArray::parse($value);
    }

    /**
     * Prepare an incoming string list or text input for storage as a PostgreSQL text[] literal.
     *
     * @param  array<string, mixed>  $attributes
     */
    public function set(Model $model, string $key, mixed $value, array $attributes): ?string
    {
        $normalized = PostgresArray::fromInput($value);

        return $normalized === null ? null : PostgresArray::toLiteral($normalized);
    }
}
