<?php

namespace App\Http\Middleware;

use App\Support\ServiceTokenValidator;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureAiTokenIsValid
{
    /**
     * Validate bearer or X-AI-Token header against configured AI service token in constant time.
     *
     * @param  Closure(Request): Response  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $errorResponse = ServiceTokenValidator::validate(
            $request,
            config('services.ai.token'),
            'X-AI-Token',
            'AI API token is not configured.',
        );

        if ($errorResponse !== null) {
            return $errorResponse;
        }

        return $next($request);
    }
}
