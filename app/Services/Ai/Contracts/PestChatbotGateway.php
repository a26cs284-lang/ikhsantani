<?php

namespace App\Services\Ai\Contracts;

interface PestChatbotGateway
{
    /**
     * Send a farmer/cashier pest query to the AI service and return the standardized contract payload.
     *
     * @param  array<int, array{role: string, content: string}>  $history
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
    public function ask(string $sessionId, string $message, array $history = []): array;

    /**
     * Return service health status matching GET /health.
     *
     * @return array{status: string, driver: string, reachable: bool}
     */
    public function health(): array;
}
