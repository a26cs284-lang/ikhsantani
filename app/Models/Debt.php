<?php

namespace App\Models;

use App\Enums\DebtStatus;
use Database\Factories\DebtFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int|null $transaction_id
 * @property string $invoice_number
 * @property Carbon $debt_date
 * @property string $customer_name
 * @property string|null $customer_phone
 * @property string|null $customer_village
 * @property string|null $crop_type
 * @property int $total_amount
 * @property int $paid_amount
 * @property int $remaining_amount
 * @property Carbon|null $due_date
 * @property DebtStatus $status
 * @property string|null $notes
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'transaction_id',
    'invoice_number',
    'debt_date',
    'customer_name',
    'customer_phone',
    'customer_village',
    'crop_type',
    'total_amount',
    'paid_amount',
    'remaining_amount',
    'due_date',
    'status',
    'notes',
])]
class Debt extends Model
{
    /** @use HasFactory<DebtFactory> */
    use HasFactory;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'debt_date' => 'date',
            'total_amount' => 'integer',
            'paid_amount' => 'integer',
            'remaining_amount' => 'integer',
            'due_date' => 'date',
            'status' => DebtStatus::class,
        ];
    }

    /**
     * @return BelongsTo<Transaction, $this>
     */
    public function transaction(): BelongsTo
    {
        return $this->belongsTo(Transaction::class);
    }

    /**
     * @return HasMany<DebtPayment, $this>
     */
    public function payments(): HasMany
    {
        return $this->hasMany(DebtPayment::class)->orderBy('payment_date');
    }
}
