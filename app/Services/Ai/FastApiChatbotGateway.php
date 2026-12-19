<?php

namespace App\Services\Ai;

use App\Services\Ai\Contracts\PestChatbotGateway;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;

class FastApiChatbotGateway implements PestChatbotGateway
{
    /**
     * @param  array<int, array{role: string, content: string}>  $history
     */
    public function ask(string $sessionId, string $message, array $history = []): array
    {
        $baseUrl = $this->resolveBaseUrl();
        $chatPath = $this->resolveChatPath();
        $timeout = max(5, (int) config('services.ai.timeout', 30));

        try {
            $request = Http::baseUrl($baseUrl)
                ->timeout($timeout)
                ->acceptJson();

            $token = config('services.ai.token');
            if (is_string($token) && trim($token) !== '') {
                $request = $request->withToken($token);
            }

            $response = $request->post($chatPath, [
                'session_id' => $sessionId,
                'message' => $message,
                'history' => array_values($history),
            ]);
        } catch (ConnectionException $exception) {
            throw new AiServiceException(
                'Layanan AI FastAPI tidak dapat dijangkau saat ini.',
                previous: $exception,
            );
        }

        if (! $response->successful()) {
            $errorBody = $response->json();
            $errorMessage = is_array($errorBody) && is_string($errorBody['message'] ?? null)
                ? $errorBody['message']
                : 'Layanan AI FastAPI mengembalikan error.';

            throw new AiServiceException($errorMessage);
        }

        $payload = $response->json();
        if (! is_array($payload) || ($payload['status'] ?? 'success') === 'error') {
            $errorMessage = is_array($payload) && is_string($payload['message'] ?? null)
                ? $payload['message']
                : 'Format respons layanan AI tidak valid.';

            throw new AiServiceException($errorMessage);
        }

        return $this->normalizePayload($payload, $sessionId);
    }

    public function health(): array
    {
        $rawUrl = config('services.ai.url');
        if (! is_string($rawUrl) || trim($rawUrl) === '') {
            return [
                'status' => 'unconfigured',
                'driver' => 'fastapi',
                'reachable' => false,
            ];
        }

        try {
            $response = Http::baseUrl(rtrim($rawUrl, '/'))
                ->timeout(5)
                ->acceptJson()
                ->get('/health');

            return [
                'status' => $response->successful() ? 'ok' : 'error',
                'driver' => 'fastapi',
                'reachable' => $response->successful(),
            ];
        } catch (ConnectionException) {
            return [
                'status' => 'unreachable',
                'driver' => 'fastapi',
                'reachable' => false,
            ];
        }
    }

    private function resolveBaseUrl(): string
    {
        $baseUrl = config('services.ai.url');

        if (! is_string($baseUrl) || trim($baseUrl) === '') {
            throw new AiServiceException('URL layanan AI FastAPI (AI_SERVICE_URL) belum dikonfigurasi.');
        }

        return rtrim(trim($baseUrl), '/');
    }

    private function resolveChatPath(): string
    {
        $chatPath = config('services.ai.chat_path', '/api/chat');

        if (! is_string($chatPath) || trim($chatPath) === '') {
            return '/api/chat';
        }

        return '/'.ltrim(trim($chatPath), '/');
    }

    /**
     * @param  array<mixed, mixed>  $payload
     * @return array{
     *     status: string,
     *     session_id: string,
     *     answer: string,
     *     analysis: array{detected_crop: string|null, detected_problem: string|null, problem_type: string|null},
     *     recommended_products: array<int, array{product_id: int|null, sku: string|null, reason: string}>,
     *     sources: array<int, array{title: string, url: string|null}>,
     *     follow_up_questions: array<int, string>,
     *     needs_human_consultation: bool
     * }
     */
    private function normalizePayload(array $payload, string $fallbackSessionId): array
    {
        $answer = is_string($payload['answer'] ?? null) ? trim($payload['answer']) : '';
        if ($answer === '') {
            throw new AiServiceException('Layanan AI mengembalikan jawaban kosong.');
        }

        $status = $this->nullableString($payload['status'] ?? null) ?? 'success';

        $rawAnalysis = is_array($payload['analysis'] ?? null) ? $payload['analysis'] : [];
        $analysis = [
            'detected_crop' => $this->nullableString($rawAnalysis['detected_crop'] ?? $rawAnalysis['crop'] ?? null),
            'detected_problem' => $this->nullableString($rawAnalysis['detected_problem'] ?? $rawAnalysis['problem'] ?? null),
            'problem_type' => $this->nullableString($rawAnalysis['problem_type'] ?? null),
        ];

        $recommendedProducts = [];
        $rawProducts = is_array($payload['recommended_products'] ?? null) ? $payload['recommended_products'] : [];
        foreach ($rawProducts as $item) {
            if (! is_array($item)) {
                continue;
            }

            $productId = is_numeric($item['product_id'] ?? null) ? (int) $item['product_id'] : null;
            $sku = $this->nullableString($item['sku'] ?? null);
            if ($productId === null && $sku === null) {
                continue;
            }

            $recommendedProducts[] = [
                'product_id' => $productId,
                'sku' => $sku,
                'reason' => is_string($item['reason'] ?? null) ? trim($item['reason']) : '',
            ];
        }

        $sources = [];
        $rawSources = is_array($payload['sources'] ?? null) ? $payload['sources'] : [];
        foreach ($rawSources as $source) {
            if (! is_array($source)) {
                continue;
            }

            $title = $this->nullableString($source['title'] ?? null);
            if ($title === null) {
                continue;
            }

            $sources[] = [
                'title' => $title,
                'url' => $this->nullableString($source['url'] ?? null),
            ];
        }

        $followUpQuestions = [];
        $rawFollowUps = is_array($payload['follow_up_questions'] ?? null) ? $payload['follow_up_questions'] : [];
        foreach ($rawFollowUps as $question) {
            if (is_string($question) && trim($question) !== '') {
                $followUpQuestions[] = trim($question);
            }
        }

        $needsHumanConsultation = array_key_exists('needs_human_consultation', $payload)
            ? (bool) $payload['needs_human_consultation']
            : in_array($status, ['not_matched', 'below_threshold'], true);

        return [
            'status' => $status,
            'session_id' => $this->nullableString($payload['session_id'] ?? null) ?? $fallbackSessionId,
            'answer' => $answer,
            'analysis' => $analysis,
            'recommended_products' => $recommendedProducts,
            'sources' => $sources,
            'follow_up_questions' => array_slice($followUpQuestions, 0, 4),
            'needs_human_consultation' => $needsHumanConsultation,
        ];
    }

    private function nullableString(mixed $value): ?string
    {
        if (! is_string($value)) {
            return null;
        }

        $trimmed = trim($value);

        return $trimmed === '' ? null : $trimmed;
    }
}
