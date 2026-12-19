<?php

namespace App\Http\Controllers;

use App\Http\Requests\Chatbot\StoreChatMessageRequest;
use App\Services\Ai\AiServiceException;
use App\Services\Ai\PestChatbotService;
use Illuminate\Http\JsonResponse;
use Symfony\Component\HttpFoundation\Response;

class ChatbotController extends Controller
{
    public function store(StoreChatMessageRequest $request, PestChatbotService $chatbot): JsonResponse
    {
        /** @var array{
         *     session_id: string,
         *     message: string,
         *     history?: array<int, array{role: string, content: string}>
         * } $validated */
        $validated = $request->validated();

        try {
            $reply = $chatbot->ask(
                $validated['session_id'],
                $validated['message'],
                $validated['history'] ?? [],
            );
        } catch (AiServiceException $exception) {
            return response()->json([
                'status' => 'error',
                'message' => $exception->getMessage(),
            ], Response::HTTP_SERVICE_UNAVAILABLE);
        }

        return response()->json($reply);
    }

    public function health(PestChatbotService $chatbot): JsonResponse
    {
        return response()->json($chatbot->health());
    }
}
