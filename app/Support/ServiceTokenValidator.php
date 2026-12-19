<?php

namespace App\Support;

use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class ServiceTokenValidator
{
    /**
     * Validate a bearer or fallback custom header token in constant time, failing closed when unconfigured.
     */
    public static function validate(
        Request $request,
        mixed $expectedToken,
        string $fallbackHeader,
        string $unconfiguredMessage,
    ): ?Response {
        if (! is_string($expectedToken) || trim($expectedToken) === '') {
            return response()->json([
                'message' => $unconfiguredMessage,
            ], Response::HTTP_SERVICE_UNAVAILABLE);
        }

        $providedToken = $request->bearerToken() ?? $request->header($fallbackHeader);

        if (! is_string($providedToken) || $providedToken === '' || ! hash_equals($expectedToken, $providedToken)) {
            return response()->json([
                'message' => 'Unauthorized.',
            ], Response::HTTP_UNAUTHORIZED);
        }

        return null;
    }
}
