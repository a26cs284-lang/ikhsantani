<?php

namespace App\Services\Ai;

use App\Models\Product;
use App\Services\Ai\Contracts\PestChatbotGateway;
use App\Support\StorePresenter;
use Illuminate\Database\Eloquent\Builder;

class PestChatbotService
{
    public function __construct(
        private readonly FastApiChatbotGateway $fastApiGateway,
        private readonly MockPestChatbotGateway $mockGateway,
    ) {}

    /**
     * Forward chat prompt to the active AI driver and hydrate live store product details.
     *
     * @param  array<int, array{role: string, content: string}>  $history
     * @return array{
     *     status: string,
     *     mode: 'mock'|'fastapi',
     *     session_id: string,
     *     answer: string,
     *     analysis: array{detected_crop: string|null, detected_problem: string|null, problem_type: string|null},
     *     recommended_products: list<array<string, mixed>>,
     *     sources: array<int, array{title: string, url: string|null}>,
     *     follow_up_questions: array<int, string>,
     *     needs_human_consultation: bool
     * }
     */
    public function ask(string $sessionId, string $message, array $history = []): array
    {
        $mode = $this->resolveDriver();
        $gateway = $this->gatewayFor($mode);

        $response = $gateway->ask($sessionId, $message, $history);

        return [
            'status' => $response['status'],
            'mode' => $mode,
            'session_id' => $response['session_id'],
            'answer' => $response['answer'],
            'analysis' => $response['analysis'],
            'recommended_products' => $this->hydrateProducts($response['recommended_products']),
            'sources' => $response['sources'],
            'follow_up_questions' => $response['follow_up_questions'],
            'needs_human_consultation' => $response['needs_human_consultation'],
        ];
    }

    /**
     * @return array{status: string, driver: string, reachable: bool}
     */
    public function health(): array
    {
        return $this->gatewayFor($this->resolveDriver())->health();
    }

    /**
     * @return 'mock'|'fastapi'
     */
    public function resolveDriver(): string
    {
        $driver = config('services.ai.driver', 'mock');

        if (is_string($driver) && in_array(strtolower(trim($driver)), ['fastapi', 'http'], true)) {
            return 'fastapi';
        }

        return 'mock';
    }

    private function gatewayFor(string $mode): PestChatbotGateway
    {
        return $mode === 'fastapi'
            ? $this->fastApiGateway
            : $this->mockGateway;
    }

    /**
     * @param  array<int, array{product_id: int|null, sku: string|null, reason: string}>  $rawRecommendations
     * @return list<array<string, mixed>>
     */
    private function hydrateProducts(array $rawRecommendations): array
    {
        if ($rawRecommendations === []) {
            return [];
        }

        $ids = [];
        $skus = [];

        foreach ($rawRecommendations as $item) {
            if ($item['product_id'] !== null) {
                $ids[] = $item['product_id'];
            }
            if ($item['sku'] !== null) {
                $skus[] = $item['sku'];
            }
        }

        if ($ids === [] && $skus === []) {
            return [];
        }

        $products = Product::query()
            ->where(function (Builder $query) use ($ids, $skus): void {
                if ($ids !== []) {
                    $query->whereIn('id', array_values(array_unique($ids)));
                }
                if ($skus !== []) {
                    if ($ids !== []) {
                        $query->orWhereIn('sku', array_values(array_unique($skus)));
                    } else {
                        $query->whereIn('sku', array_values(array_unique($skus)));
                    }
                }
            })
            ->get();

        $byId = $products->keyBy('id');
        $bySku = $products->keyBy(static fn (Product $product): string => mb_strtolower($product->sku));

        $hydrated = [];
        $seenIds = [];

        foreach ($rawRecommendations as $item) {
            $product = null;
            if ($item['product_id'] !== null) {
                $product = $byId->get($item['product_id']);
            }
            if ($product === null && $item['sku'] !== null) {
                $product = $bySku->get(mb_strtolower($item['sku']));
            }

            if (! $product instanceof Product || isset($seenIds[$product->id])) {
                continue;
            }

            $seenIds[$product->id] = true;

            $hydrated[] = [
                ...StorePresenter::publicProduct($product),
                'reason' => $item['reason'],
            ];
        }

        return $hydrated;
    }
}
