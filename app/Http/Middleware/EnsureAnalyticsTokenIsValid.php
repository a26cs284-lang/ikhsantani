<?php

namespace App\Http\Middleware;

use App\Support\ServiceTokenValidator;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureAnalyticsTokenIsValid
{
    /**
     * Validate bearer or X-Analytics-Token header against configured token in constant time.
     *
     * @param  Closure(Request): Response  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $errorResponse = ServiceTokenValidator::validate(
            $request,
            config('services.analytics.token'),
            'X-Analytics-Token',
            'Analytics API token is not configured.',
        );

        if ($errorResponse !== null) {
            return $errorResponse;
        }

        return $next($request);
    }
}
