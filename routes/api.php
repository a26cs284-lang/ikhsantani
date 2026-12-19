<?php

use App\Http\Controllers\Api\AiCatalogController;
use App\Http\Controllers\Api\AnalyticsController;
use App\Http\Middleware\EnsureAiTokenIsValid;
use App\Http\Middleware\EnsureAnalyticsTokenIsValid;
use Illuminate\Support\Facades\Route;

Route::prefix('analytics')
    ->middleware([EnsureAnalyticsTokenIsValid::class, 'throttle:60,1'])
    ->group(function (): void {
        Route::get('snapshot', [AnalyticsController::class, 'snapshot'])
            ->name('api.analytics.snapshot');
    });

Route::prefix('ai')
    ->middleware([EnsureAiTokenIsValid::class, 'throttle:60,1'])
    ->group(function (): void {
        Route::get('catalog', AiCatalogController::class)
            ->name('api.ai.catalog');
    });
