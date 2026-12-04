<?php

namespace App\Actions\Debt;

use App\Enums\DebtPaymentMethod;
use App\Enums\DebtStatus;
use App\Models\Debt;
use App\Models\DebtPayment;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class RecordDebtPaymentAction
{
    /**
     * Record a partial or full debt payment atomically.
     *
     * @param  array{amount: int, payment_method: string, note?: string|null}  $payload
     */
    public function handle(Debt $debt, User $recorder, array $payload): DebtPayment
    {
        return DB::transaction(function () use ($debt, $recorder, $payload): DebtPayment {
            $lockedDebt = Debt::query()
                ->whereKey($debt->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($lockedDebt->remaining_amount <= 0) {
                throw ValidationException::withMessages([
                    'amount' => 'Bon ini sudah berstatus lunas.',
                ]);
            }

            $amount = (int) $payload['amount'];
            if ($amount > $lockedDebt->remaining_amount) {
                throw ValidationException::withMessages([
                    'amount' => 'Nominal pembayaran melebihi sisa piutang saat ini.',
                ]);
            }

            $payment = $lockedDebt->payments()->create([
                'payment_date' => now()->toDateString(),
                'amount' => $amount,
                'payment_method' => DebtPaymentMethod::from($payload['payment_method']),
                'note' => isset($payload['note']) && trim($payload['note']) !== ''
                    ? trim($payload['note'])
                    : 'Pembayaran cicilan / pelunasan bon',
                'recorded_by' => $recorder->id,
            ]);

            $newPaidAmount = $lockedDebt->paid_amount + $amount;
            $newRemainingAmount = max(0, $lockedDebt->remaining_amount - $amount);

            $lockedDebt->update([
                'paid_amount' => $newPaidAmount,
                'remaining_amount' => $newRemainingAmount,
                'status' => $newRemainingAmount === 0 ? DebtStatus::Paid : DebtStatus::Partial,
            ]);

            return $payment;
        });
    }
}
