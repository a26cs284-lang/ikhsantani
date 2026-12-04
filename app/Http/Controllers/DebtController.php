<?php

namespace App\Http\Controllers;

use App\Actions\Debt\RecordDebtPaymentAction;
use App\Enums\DebtStatus;
use App\Http\Requests\Debt\RecordDebtPaymentRequest;
use App\Models\Debt;
use App\Models\User;
use App\Support\StorePresenter;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class DebtController extends Controller
{
    public function index(): Response
    {
        $debts = Debt::query()
            ->with('payments')
            ->orderByRaw("CASE status WHEN 'unpaid' THEN 0 WHEN 'partial' THEN 1 ELSE 2 END")
            ->orderByRaw('CASE WHEN due_date IS NULL THEN 1 ELSE 0 END')
            ->orderBy('due_date')
            ->get();

        $totalOutstanding = (int) $debts->sum('remaining_amount');
        $totalPaid = (int) $debts->sum('paid_amount');
        $totalAllDebt = (int) $debts->sum('total_amount');
        $activeDebtorsCount = $debts->where('status', '!=', DebtStatus::Paid)->count();

        return Inertia::render('debts/index', [
            'debts' => $debts->map(fn (Debt $debt): array => StorePresenter::debt($debt))->values()->all(),
            'summary' => [
                'totalOutstanding' => $totalOutstanding,
                'totalPaid' => $totalPaid,
                'totalAllDebt' => $totalAllDebt,
                'activeDebtorsCount' => $activeDebtorsCount,
            ],
        ]);
    }

    public function storePayment(
        RecordDebtPaymentRequest $request,
        Debt $debt,
        RecordDebtPaymentAction $recordPayment,
    ): RedirectResponse {
        /** @var User $recorder */
        $recorder = $request->user();

        /** @var array{amount: int, payment_method: string, note?: string|null} $validated */
        $validated = $request->validated();

        $recordPayment->handle($debt, $recorder, $validated);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Pembayaran bon petani berhasil dicatat.',
        ]);

        return back();
    }
}
