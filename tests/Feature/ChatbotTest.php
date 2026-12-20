<?php

use App\Models\CropAdvisory;
use App\Models\Product;
use App\Models\User;
use Illuminate\Http\Client\Request as HttpClientRequest;
use Illuminate\Support\Facades\Http;

test('guests cannot access chatbot endpoints or legacy advisories route', function (): void {
    $this->postJson(route('chatbot.messages.store'), [
        'session_id' => 'guest-session',
        'message' => 'Tomat bercak daun',
    ])->assertUnauthorized();

    $this->getJson(route('chatbot.health'))
        ->assertUnauthorized();

    $this->get(route('advisories.index'))
        ->assertRedirect(route('login'));
});

test('legacy advisories route redirects authenticated users to dashboard with chatbot modal open', function (): void {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->get(route('advisories.index'))
        ->assertRedirect(route('dashboard', ['chatbot' => 1]));
});

test('chatbot validates required fields and history structure', function (): void {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->postJson(route('chatbot.messages.store'), [
            'session_id' => '',
            'message' => '',
            'history' => [
                ['role' => 'system', 'content' => 'invalid'],
            ],
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['session_id', 'message', 'history.0.role']);
});

test('mock chatbot driver matches products and advisories, deduplicates active ingredients, and hydrates live stock', function (): void {
    config()->set('services.ai.driver', 'mock');

    $user = User::factory()->create();

    $primaryProduct = Product::factory()->create([
        'sku' => 'ANT-70WP',
        'name' => 'Antracol 70 WP',
        'category' => 'Fungisida',
        'selling_price' => 45000,
        'cost_price' => 35000,
        'stock' => 12,
        'active_ingredient' => ['Propineb 70%'],
        'target_pests' => ['Bercak daun', 'Busuk daun'],
        'product_info_source' => 'Label Kemasan Resmi Bayer',
    ]);

    Product::factory()->create([
        'sku' => 'DUP-70WP',
        'name' => 'Alternatif Propineb',
        'category' => 'Fungisida',
        'selling_price' => 40000,
        'stock' => 3,
        'active_ingredient' => ['Propineb 70%'],
        'target_pests' => ['Bercak daun'],
    ]);

    $deletedProduct = Product::factory()->create([
        'sku' => 'DEL-01',
        'name' => 'Antracol Lama',
        'target_pests' => ['Bercak daun'],
    ]);
    $deletedProduct->delete();

    $advisory = CropAdvisory::factory()->create([
        'crop_name' => 'Tomat',
        'problem_name' => 'Bercak Coklat Daun',
        'problem_type' => 'Penyakit Jamur',
        'symptoms' => 'Daun menguning dengan bercak coklat melingkar.',
        'preventive_advice' => 'Buang daun terinfeksi berat dan jaga jarak tanam.',
        'source_name' => ['Balitsa Kementan'],
        'source_url' => ['https://example.org/balitsa-tomat'],
    ]);
    $advisory->recommendedProducts()->attach($primaryProduct->id, ['sort_order' => 0]);

    $response = $this->actingAs($user)
        ->postJson(route('chatbot.messages.store'), [
            'session_id' => 'sim-001',
            'message' => 'Tanaman tomat daun menguning bercak coklat',
        ])
        ->assertOk()
        ->assertJsonPath('status', 'success')
        ->assertJsonPath('mode', 'mock')
        ->assertJsonPath('session_id', 'sim-001')
        ->assertJsonPath('analysis.detected_crop', 'Tomat')
        ->assertJsonPath('analysis.detected_problem', 'Bercak Coklat Daun')
        ->assertJsonCount(1, 'recommended_products')
        ->assertJsonPath('recommended_products.0.id', $primaryProduct->id)
        ->assertJsonPath('recommended_products.0.sellingPrice', 45000)
        ->assertJsonPath('recommended_products.0.stock', 12)
        ->assertJsonPath('sources.0.title', 'Balitsa Kementan')
        ->assertJsonMissingPath('recommended_products.0.costPrice');

    expect($response->json('answer'))->toContain('label kemasan');

    $this->actingAs($user)
        ->getJson(route('chatbot.health'))
        ->assertOk()
        ->assertJson([
            'status' => 'ok',
            'driver' => 'mock',
            'reachable' => true,
        ]);
});

test('mock chatbot refuses to invent dosage instructions and flags human consultation', function (): void {
    config()->set('services.ai.driver', 'mock');
    $user = User::factory()->create();

    $response = $this->actingAs($user)
        ->postJson(route('chatbot.messages.store'), [
            'session_id' => 'sim-dosage',
            'message' => 'Berapa dosis takaran ml per tangki untuk racikan?',
        ])
        ->assertOk()
        ->assertJsonPath('needs_human_consultation', true);

    expect($response->json('answer'))->toContain('label kemasan');
});

test('fastapi chatbot driver calls external service and hydrates live products excluding deleted items', function (): void {
    config()->set('services.ai.driver', 'fastapi');
    config()->set('services.ai.url', 'http://127.0.0.1:8001');
    config()->set('services.ai.token', 'secret-ai-token');

    $user = User::factory()->create();

    $productById = Product::factory()->create([
        'sku' => 'AMIS-325',
        'name' => 'Amistartop 325 SC',
        'selling_price' => 115000,
        'cost_price' => 95000,
        'stock' => 7,
    ]);

    $productBySku = Product::factory()->create([
        'sku' => 'CUR-250',
        'name' => 'Curacron 500 EC',
        'selling_price' => 65000,
        'stock' => 0,
    ]);

    $deletedProduct = Product::factory()->create(['sku' => 'GONE-01']);
    $deletedProduct->delete();

    Http::fake([
        'http://127.0.0.1:8001/api/chat' => Http::response([
            'status' => 'success',
            'session_id' => 'sess-fast-1',
            'answer' => 'Terindikasi serangan busuk daun dan hama ulat.',
            'analysis' => [
                'detected_crop' => 'Kentang',
                'detected_problem' => 'Busuk Daun',
                'problem_type' => 'Penyakit Jamur',
            ],
            'recommended_products' => [
                [
                    'product_id' => $productById->id,
                    'sku' => $productById->sku,
                    'reason' => 'Fungisida sistemik untuk busuk daun.',
                ],
                [
                    'product_id' => null,
                    'sku' => $productBySku->sku,
                    'reason' => 'Alternatif pengendali hama.',
                ],
                [
                    'product_id' => $deletedProduct->id,
                    'sku' => $deletedProduct->sku,
                    'reason' => 'Produk terhapus harus diabaikan.',
                ],
            ],
            'sources' => [
                ['title' => 'Katalog Syngenta', 'url' => 'https://example.org/syngenta'],
            ],
            'follow_up_questions' => ['Sudah berapa hari gejalanya?'],
            'needs_human_consultation' => false,
        ], 200),
        'http://127.0.0.1:8001/health' => Http::response(['status' => 'ok'], 200),
    ]);

    $this->actingAs($user)
        ->postJson(route('chatbot.messages.store'), [
            'session_id' => 'sess-fast-1',
            'message' => 'Kentang busuk daun',
            'history' => [
                ['role' => 'user', 'content' => 'Halo'],
                ['role' => 'assistant', 'content' => 'Halo!'],
            ],
        ])
        ->assertOk()
        ->assertJsonPath('mode', 'fastapi')
        ->assertJsonPath('answer', 'Terindikasi serangan busuk daun dan hama ulat.')
        ->assertJsonCount(2, 'recommended_products')
        ->assertJsonPath('recommended_products.0.id', $productById->id)
        ->assertJsonPath('recommended_products.0.sellingPrice', 115000)
        ->assertJsonPath('recommended_products.0.stock', 7)
        ->assertJsonPath('recommended_products.1.id', $productBySku->id)
        ->assertJsonPath('recommended_products.1.stock', 0)
        ->assertJsonMissingPath('recommended_products.0.costPrice');

    Http::assertSent(function (HttpClientRequest $request): bool {
        return $request->url() === 'http://127.0.0.1:8001/api/chat'
            && $request->hasHeader('Authorization', 'Bearer secret-ai-token')
            && $request['session_id'] === 'sess-fast-1'
            && $request['message'] === 'Kentang busuk daun'
            && count($request['history']) === 2;
    });

    $this->actingAs($user)
        ->getJson(route('chatbot.health'))
        ->assertOk()
        ->assertJson([
            'status' => 'ok',
            'driver' => 'fastapi',
            'reachable' => true,
        ]);
});

test('fastapi chatbot driver returns 503 gracefully when service is unconfigured or fails', function (): void {
    config()->set('services.ai.driver', 'fastapi');
    config()->set('services.ai.url', null);

    $user = User::factory()->create();

    $this->actingAs($user)
        ->postJson(route('chatbot.messages.store'), [
            'session_id' => 'sess-err-1',
            'message' => 'Tomat layu',
        ])
        ->assertServiceUnavailable()
        ->assertJsonPath('status', 'error');

    config()->set('services.ai.url', 'http://127.0.0.1:8001');
    Http::fake([
        'http://127.0.0.1:8001/api/chat' => Http::response(['message' => 'Model timeout'], 500),
    ]);

    $this->actingAs($user)
        ->postJson(route('chatbot.messages.store'), [
            'session_id' => 'sess-err-2',
            'message' => 'Tomat layu',
        ])
        ->assertServiceUnavailable()
        ->assertJson([
            'status' => 'error',
            'message' => 'Model timeout',
        ]);
});

test('fastapi chatbot driver surfaces 429 quota error message gracefully', function (): void {
    config()->set('services.ai.driver', 'fastapi');
    config()->set('services.ai.url', 'http://127.0.0.1:8001');

    $user = User::factory()->create();

    Http::fake([
        'http://127.0.0.1:8001/api/chat' => Http::response([
            'status' => 'error',
            'code' => 'AI_QUOTA_EXCEEDED',
            'message' => 'Kuota gratis Groq sedang penuh.',
        ], 429),
    ]);

    $this->actingAs($user)
        ->postJson(route('chatbot.messages.store'), [
            'session_id' => 'sess-err-429',
            'message' => 'Tomat layu',
        ])
        ->assertServiceUnavailable()
        ->assertJson([
            'status' => 'error',
            'message' => 'Kuota gratis Groq sedang penuh.',
        ]);
});

test('fastapi chatbot driver respects custom chat path configuration', function (): void {
    config()->set('services.ai.driver', 'fastapi');
    config()->set('services.ai.url', 'http://127.0.0.1:8001');
    config()->set('services.ai.chat_path', 'api/v1/chat');
    config()->set('services.ai.token', 'secret-ai-token');

    $user = User::factory()->create();

    Http::fake([
        'http://127.0.0.1:8001/api/v1/chat' => Http::response([
            'status' => 'matched',
            'session_id' => 'sess-v1',
            'answer' => 'Gunakan fungisida sesuai label kemasan.',
            'recommended_products' => [],
        ], 200),
    ]);

    $this->actingAs($user)
        ->postJson(route('chatbot.messages.store'), [
            'session_id' => 'sess-v1',
            'message' => 'Daun tomat bercak',
        ])
        ->assertOk()
        ->assertJsonPath('status', 'matched');

    Http::assertSent(fn (HttpClientRequest $request): bool => $request->url() === 'http://127.0.0.1:8001/api/v1/chat');
});
