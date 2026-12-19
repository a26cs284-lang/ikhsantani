<?php

use App\Http\Controllers\ChatbotController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\DebtController;
use App\Http\Controllers\InventoryController;
use App\Http\Controllers\PosController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Laravel\Fortify\Contracts\LoginViewResponse;
use Symfony\Component\HttpFoundation\Response;

Route::get('/', function (Request $request): Response {
    if ($request->user() !== null) {
        return redirect()->route('dashboard');
    }

    return app(LoginViewResponse::class)->toResponse($request);
})->name('home');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('dashboard', DashboardController::class)->name('dashboard');

    Route::get('inventory', [InventoryController::class, 'index'])->name('inventory.index');
    Route::get('inventory/export', [InventoryController::class, 'export'])->name('inventory.export');
    Route::post('inventory', [InventoryController::class, 'store'])->name('inventory.store');
    Route::put('inventory/{product}', [InventoryController::class, 'update'])->name('inventory.update');
    Route::patch('inventory/{product}/stock', [InventoryController::class, 'adjustStock'])->name('inventory.adjust-stock');
    Route::delete('inventory/{product}', [InventoryController::class, 'destroy'])->name('inventory.destroy');

    Route::get('pos', [PosController::class, 'index'])->name('pos.index');
    Route::post('pos/transactions', [PosController::class, 'store'])->name('pos.transactions.store');

    Route::get('debts', [DebtController::class, 'index'])->name('debts.index');
    Route::post('debts/{debt}/payments', [DebtController::class, 'storePayment'])->name('debts.payments.store');

    Route::post('chatbot/messages', [ChatbotController::class, 'store'])->name('chatbot.messages.store');
    Route::get('chatbot/health', [ChatbotController::class, 'health'])->name('chatbot.health');

    Route::get('advisories', fn (): Response => to_route('dashboard', ['chatbot' => 1]))->name('advisories.index');
});

require __DIR__.'/settings.php';
