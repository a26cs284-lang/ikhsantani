<?php

namespace App\Models;

use App\Enums\PaymentMethod;
use Database\Factories\TransactionFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $invoice_number
 * @property Carbon $transaction_date
 * @property int|null $user_id
 * @property string $cashier_name
 * @property string $customer_name
 * @property string|null $customer_phone
 * @property string|null $customer_village
 * @property int $total_amount
 * @property PaymentMethod $payment_method
 * @property int $amount_paid
 * @property int $debt_amount
 * @property Carbon|null $due_date
 * @property string|null $notes
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'invoice_number',
    'transaction_date',
    'user_id',
    'cashier_name',
    'customer_name',
    'customer_phone',
    'customer_village',
    'total_amount',
    'payment_method',
    'amount_paid',
    'debt_amount',
    'due_date',
    'notes',
])]
class Transaction extends Model
{
    /** @use HasFactory<TransactionFactory> */
    use HasFactory;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'transaction_date' => 'datetime',
            'total_amount' => 'integer',
            'payment_method' => PaymentMethod::class,
            'amount_paid' => 'integer',
            'debt_amount' => 'integer',
            'due_date' => 'date',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return HasMany<TransactionItem, $this>
     */
    public function items(): HasMany
    {
        return $this->hasMany(TransactionItem::class);
    }

    /**
     * @return HasOne<Debt, $this>
     */
    public function debt(): HasOne
    {
        return $this->hasOne(Debt::class);
    }
}
