<?php

namespace App\Services\Ai;

use App\Models\CropAdvisory;
use App\Models\Product;
use App\Services\Ai\Contracts\PestChatbotGateway;

/**
 * Simulasi sementara layanan AI FastAPI (Opsi A).
 *
 * File ini meniru API Contract POST /api/chat menggunakan data produk & advisory lokal
 * agar UI Modal Chatbot dan route Laravel bisa diuji end-to-end sebelum service Python
 * FastAPI dari tim AI Engineer siap. Setelah AI_SERVICE_DRIVER=fastapi dan AI_SERVICE_URL
 * dikonfigurasi ke service asli, file ini dapat dihapus dengan aman.
 */
class MockPestChatbotGateway implements PestChatbotGateway
{
    /**
     * @var array<int, string>
     */
    private const STOPWORDS = [
        'ada', 'adalah', 'agar', 'apa', 'apakah', 'atau', 'bagaimana', 'bagus',
        'bantu', 'berapa', 'bisa', 'buat', 'cara', 'cocok', 'dan', 'dari', 'dengan',
        'di', 'dong', 'gimana', 'harus', 'ini', 'itu', 'jadi', 'juga', 'kak',
        'kalau', 'kami', 'karena', 'ke', 'kena', 'kenapa', 'kira', 'kita', 'lagi',
        'masalah', 'mau', 'minta', 'mohon', 'nya', 'obat', 'pak', 'pakai', 'pada',
        'punya', 'rekomendasi', 'sama', 'saya', 'sebaiknya', 'solusi', 'sudah',
        'tanaman', 'tanya', 'tolong', 'untuk', 'yang', 'ya',
    ];

    /**
     * @var array<int, string>
     */
    private const GREETING_KEYWORDS = [
        'halo', 'hai', 'hello', 'hi', 'pagi', 'siang', 'sore', 'malam', 'sampurasun', 'assalamualaikum', 'tes', 'test',
    ];

    /**
     * @var array<int, string>
     */
    private const DOSAGE_KEYWORDS = [
        'dosis', 'takaran', 'racik', 'racikan', 'campur', 'campuran', 'sendok', 'tutup', 'tangki', 'ml', 'liter',
    ];

    /**
     * @param  array<int, array{role: string, content: string}>  $history
     */
    public function ask(string $sessionId, string $message, array $history = []): array
    {
        $normalized = mb_strtolower(trim($message));
        $tokens = $this->tokenize($normalized);
        $asksDosage = $this->containsAnyKeyword($normalized, self::DOSAGE_KEYWORDS);

        if ($tokens === [] || ($this->isGreetingOnly($tokens) && ! $asksDosage)) {
            return $this->greetingResponse($sessionId);
        }

        $advisoryMatch = $this->findBestAdvisory($tokens);
        $matchedAdvisory = $advisoryMatch['advisory'];
        $advisoryScore = $advisoryMatch['score'];

        $rankedProducts = $this->findMatchingProducts($tokens, $matchedAdvisory, $advisoryScore);

        $detectedCrop = $matchedAdvisory !== null
            ? $matchedAdvisory->crop_name
            : $this->guessCropFromTokens($tokens);
        $detectedProblem = $matchedAdvisory?->problem_name;
        $problemType = $matchedAdvisory?->problem_type;

        $sources = $this->collectSources($matchedAdvisory, $rankedProducts);

        if ($rankedProducts === [] && $matchedAdvisory === null) {
            return $this->fallbackResponse($sessionId, $asksDosage, $detectedCrop);
        }

        $answerLines = [];
        if ($asksDosage) {
            $answerLines[] = 'Catatan: IkhsanTani hanya menjual produk kemasan pabrikan jadi dan tidak menetapkan takaran atau racikan campuran. Untuk dosis dan cara pakai, ikuti petunjuk pada label kemasan resmi atau tanyakan langsung ke Pak Usman.';
        }

        if ($matchedAdvisory !== null) {
            $answerLines[] = sprintf(
                'Indikasi mengarah ke %s (%s) pada %s.',
                $matchedAdvisory->problem_name,
                $matchedAdvisory->problem_type,
                $matchedAdvisory->crop_name,
            );
            $answerLines[] = 'Langkah awal: '.$matchedAdvisory->preventive_advice;
        } else {
            $answerLines[] = 'Berikut produk kemasan yang relevan dengan keluhan yang Anda sebutkan.';
        }

        if ($rankedProducts !== []) {
            $productSummary = array_map(
                static fn (array $entry): string => sprintf(
                    '• %s (%s)',
                    $entry['product']->name,
                    $entry['product']->stock > 0 ? "stok {$entry['product']->stock}" : 'stok habis',
                ),
                $rankedProducts,
            );
            $answerLines[] = "Rekomendasi produk toko:\n".implode("\n", $productSummary);
        }

        if (! $asksDosage) {
            $answerLines[] = 'Untuk aturan pakai dan takaran, ikuti petunjuk pada label kemasan produk atau konsultasikan dengan Pak Usman.';
        }

        $recommendedProducts = array_map(
            static fn (array $entry): array => [
                'product_id' => $entry['product']->id,
                'sku' => $entry['product']->sku,
                'reason' => $entry['reason'],
            ],
            $rankedProducts,
        );

        $hasAvailableStock = false;
        foreach ($rankedProducts as $entry) {
            if ($entry['product']->stock > 0) {
                $hasAvailableStock = true;
                break;
            }
        }

        return [
            'status' => 'success',
            'session_id' => $sessionId,
            'answer' => implode("\n\n", $answerLines),
            'analysis' => [
                'detected_crop' => $detectedCrop,
                'detected_problem' => $detectedProblem,
                'problem_type' => $problemType,
            ],
            'recommended_products' => $recommendedProducts,
            'sources' => $sources,
            'follow_up_questions' => $this->buildFollowUps($detectedCrop, $rankedProducts !== []),
            'needs_human_consultation' => $asksDosage || ! $hasAvailableStock,
        ];
    }

    public function health(): array
    {
        return [
            'status' => 'ok',
            'driver' => 'mock',
            'reachable' => true,
        ];
    }

    /**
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
    private function greetingResponse(string $sessionId): array
    {
        return [
            'status' => 'success',
            'session_id' => $sessionId,
            'answer' => "Halo! Saya asisten Solusi Hama IkhsanTani (Mode Simulasi).\n\nCeritakan jenis tanaman dan gejala yang terlihat di lahan, misalnya daun bercak coklat, daun keriting, ulat grayak, atau gulma rumput, nanti saya bantu carikan produk kemasan yang tersedia di toko.",
            'analysis' => [
                'detected_crop' => null,
                'detected_problem' => null,
                'problem_type' => null,
            ],
            'recommended_products' => [],
            'sources' => [],
            'follow_up_questions' => [
                'Tomat daun menguning dan bercak coklat',
                'Cabai ada ulat grayak',
                'Banyak gulma rumput di kebun',
            ],
            'needs_human_consultation' => false,
        ];
    }

    /**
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
    private function fallbackResponse(string $sessionId, bool $asksDosage, ?string $detectedCrop): array
    {
        $message = $asksDosage
            ? 'IkhsanTani hanya menjual produk kemasan pabrikan jadi dan tidak menetapkan dosis atau racikan campuran. Silakan ikuti petunjuk label kemasan resmi produk yang dibeli atau konsultasikan langsung dengan Pak Usman.'
            : 'Saya belum menemukan kecocokan produk yang spesifik di katalog untuk keluhan tersebut. Coba sebutkan komoditas tanaman serta gejala utamanya (misalnya bercak daun, ulat, kutu kebul, atau patek), atau konsultasikan langsung dengan Pak Usman.';

        return [
            'status' => 'success',
            'session_id' => $sessionId,
            'answer' => $message,
            'analysis' => [
                'detected_crop' => $detectedCrop,
                'detected_problem' => null,
                'problem_type' => null,
            ],
            'recommended_products' => [],
            'sources' => [],
            'follow_up_questions' => [
                'Tomat kena bercak atau busuk daun',
                'Kentang daun layu dan busuk',
                'Kubis dimakan ulat daun',
            ],
            'needs_human_consultation' => true,
        ];
    }

    /**
     * @return list<string>
     */
    private function tokenize(string $text): array
    {
        $cleaned = preg_replace('/[^\p{L}\p{N}\s]+/u', ' ', $text) ?? '';
        $parts = preg_split('/\s+/u', trim($cleaned)) ?: [];

        $tokens = [];
        foreach ($parts as $part) {
            if (mb_strlen($part) < 2) {
                continue;
            }
            if (in_array($part, self::STOPWORDS, true)) {
                continue;
            }
            $tokens[] = $part;
        }

        return array_values(array_unique($tokens));
    }

    /**
     * @param  list<string>  $tokens
     */
    private function isGreetingOnly(array $tokens): bool
    {
        foreach ($tokens as $token) {
            if (! in_array($token, self::GREETING_KEYWORDS, true)) {
                return false;
            }
        }

        return true;
    }

    /**
     * @param  array<int, string>  $keywords
     */
    private function containsAnyKeyword(string $text, array $keywords): bool
    {
        foreach ($keywords as $keyword) {
            if (preg_match('/\b'.preg_quote($keyword, '/').'\b/u', $text) === 1) {
                return true;
            }
        }

        return false;
    }

    /**
     * @param  list<string>  $tokens
     * @return array{advisory: CropAdvisory|null, score: int}
     */
    private function findBestAdvisory(array $tokens): array
    {
        $advisories = CropAdvisory::query()
            ->with('recommendedProducts')
            ->orderBy('id')
            ->get();

        $bestAdvisory = null;
        $bestScore = 0;

        foreach ($advisories as $advisory) {
            $haystack = mb_strtolower(implode(' ', [
                $advisory->crop_name,
                $advisory->problem_name,
                $advisory->problem_type,
                $advisory->symptoms,
            ]));

            $score = 0;
            foreach ($tokens as $token) {
                if (str_contains($haystack, $token)) {
                    $score += str_contains(mb_strtolower($advisory->crop_name.' '.$advisory->problem_name), $token) ? 3 : 1;
                }
            }

            if ($score > $bestScore) {
                $bestScore = $score;
                $bestAdvisory = $advisory;
            }
        }

        return [
            'advisory' => $bestScore > 0 ? $bestAdvisory : null,
            'score' => $bestScore,
        ];
    }

    /**
     * @param  list<string>  $tokens
     * @return list<array{product: Product, score: int, reason: string}>
     */
    private function findMatchingProducts(array $tokens, ?CropAdvisory $advisory, int $advisoryScore): array
    {
        /** @var array<int, array{product: Product, score: int, reason: string}> $candidates */
        $candidates = [];

        if ($advisory !== null && $advisoryScore >= 2) {
            foreach ($advisory->recommendedProducts as $product) {
                $candidates[$product->id] = [
                    'product' => $product,
                    'score' => 100 + $advisoryScore + ($product->stock > 0 ? 10 : 0),
                    'reason' => sprintf(
                        'Direkomendasikan untuk %s (%s).',
                        $advisory->problem_name,
                        $advisory->crop_name,
                    ),
                ];
            }
        }

        $products = Product::query()->orderBy('id')->get();

        foreach ($products as $product) {
            $ingredientsText = implode(', ', $product->active_ingredient ?? []);
            $pestsText = implode(', ', $product->target_pests ?? []);
            $nameAndCategory = mb_strtolower($product->name.' '.$product->category);
            $technicalText = mb_strtolower($ingredientsText.' '.$pestsText);

            $score = 0;
            $matchedTerms = [];
            foreach ($tokens as $token) {
                if (str_contains($nameAndCategory, $token)) {
                    $score += 4;
                    $matchedTerms[] = $token;
                } elseif (str_contains($technicalText, $token)) {
                    $score += 3;
                    $matchedTerms[] = $token;
                }
            }

            if ($score <= 0) {
                continue;
            }

            $boost = ($product->stock > 0 ? 10 : 0) + ($product->product_info_source !== null ? 2 : 0);
            $totalScore = $score + $boost;

            if (isset($candidates[$product->id])) {
                $candidates[$product->id]['score'] += $score;

                continue;
            }

            $reasonParts = [];
            if ($pestsText !== '') {
                $reasonParts[] = 'Sasaran: '.$pestsText;
            }
            if ($ingredientsText !== '') {
                $reasonParts[] = 'Bahan aktif: '.$ingredientsText;
            }
            if ($reasonParts === []) {
                $reasonParts[] = sprintf('Cocok dengan kata kunci "%s" di kategori %s', implode(', ', array_unique($matchedTerms)), $product->category);
            }

            $candidates[$product->id] = [
                'product' => $product,
                'score' => $totalScore,
                'reason' => implode(' · ', $reasonParts).'.',
            ];
        }

        $sorted = array_values($candidates);
        usort($sorted, static fn (array $a, array $b): int => $b['score'] <=> $a['score']);

        // Hindari merekomendasikan dua merek berbeda dengan bahan aktif identik secara berulang.
        $selected = [];
        $seenIngredients = [];
        foreach ($sorted as $entry) {
            $ingredientKey = $this->ingredientSignature($entry['product']->active_ingredient);
            if ($ingredientKey !== '' && isset($seenIngredients[$ingredientKey])) {
                continue;
            }

            if ($ingredientKey !== '') {
                $seenIngredients[$ingredientKey] = true;
            }

            $selected[] = $entry;
            if (count($selected) >= 3) {
                break;
            }
        }

        return $selected;
    }

    /**
     * @param  list<string>|null  $ingredients
     */
    private function ingredientSignature(?array $ingredients): string
    {
        if ($ingredients === null || $ingredients === []) {
            return '';
        }

        $normalized = array_map(
            static fn (string $item): string => mb_strtolower(trim($item)),
            $ingredients,
        );
        $normalized = array_values(array_filter($normalized, static fn (string $item): bool => $item !== ''));
        sort($normalized);

        return implode('|', $normalized);
    }

    /**
     * @param  list<string>  $tokens
     */
    private function guessCropFromTokens(array $tokens): ?string
    {
        $knownCrops = [
            'tomat' => 'Tomat',
            'kentang' => 'Kentang',
            'cabai' => 'Cabai',
            'cabe' => 'Cabai',
            'kubis' => 'Kubis / Kol',
            'kol' => 'Kubis / Kol',
            'bawang' => 'Bawang Merah / Daun',
            'padi' => 'Padi',
            'wortel' => 'Wortel',
            'stroberi' => 'Stroberi',
        ];

        foreach ($tokens as $token) {
            if (isset($knownCrops[$token])) {
                return $knownCrops[$token];
            }
        }

        return null;
    }

    /**
     * @param  list<array{product: Product, score: int, reason: string}>  $rankedProducts
     * @return list<array{title: string, url: string|null}>
     */
    private function collectSources(?CropAdvisory $advisory, array $rankedProducts): array
    {
        $sources = [];
        $seenTitles = [];

        if ($advisory !== null) {
            $names = $advisory->source_name ?? [];
            $urls = $advisory->source_url ?? [];
            $count = max(count($names), count($urls));

            for ($i = 0; $i < $count; $i++) {
                $title = $names[$i] ?? ($urls[$i] ?? null);
                $url = $urls[$i] ?? null;
                if (! is_string($title) || trim($title) === '') {
                    continue;
                }
                if (isset($seenTitles[$title])) {
                    continue;
                }
                $seenTitles[$title] = true;
                $sources[] = [
                    'title' => trim($title),
                    'url' => is_string($url) && trim($url) !== '' ? trim($url) : null,
                ];
            }
        }

        foreach ($rankedProducts as $entry) {
            $source = $entry['product']->product_info_source;
            if (! is_string($source) || trim($source) === '' || isset($seenTitles[$source])) {
                continue;
            }
            $seenTitles[$source] = true;
            $sources[] = [
                'title' => trim($source),
                'url' => null,
            ];
        }

        return array_slice($sources, 0, 3);
    }

    /**
     * @return list<string>
     */
    private function buildFollowUps(?string $detectedCrop, bool $hasRecommendations): array
    {
        if ($hasRecommendations && $detectedCrop !== null) {
            return [
                "Cek produk {$detectedCrop} lain yang ready stok",
                'Ada bahan aktif alternatif jika stok habis?',
            ];
        }

        return [
            'Produk apa saja yang ready stok di toko?',
            'Cara pencegahan agar tidak menular ke tanaman lain?',
        ];
    }
}
