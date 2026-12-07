<?php

test('app layout renders pwa manifest, meta tags, and service worker registration', function () {
    $response = $this->get(route('home'));

    $response->assertOk()
        ->assertSee('rel="manifest"', false)
        ->assertSee('/manifest.webmanifest', false)
        ->assertSee('apple-mobile-web-app-capable', false)
        ->assertSee('id="app-theme-color"', false)
        ->assertSee("navigator.serviceWorker.register('/sw.js')", false);
});

test('pwa manifest, service worker, offline page, and declared icons exist on disk', function () {
    $manifestPath = public_path('manifest.webmanifest');

    expect(file_exists($manifestPath))->toBeTrue()
        ->and(file_exists(public_path('sw.js')))->toBeTrue()
        ->and(file_exists(public_path('offline.html')))->toBeTrue();

    $manifest = json_decode(file_get_contents($manifestPath), true);

    expect($manifest)->toBeArray()
        ->and($manifest['start_url'] ?? null)->toBe('/')
        ->and($manifest['display'] ?? null)->toBe('standalone')
        ->and($manifest['icons'] ?? [])->toBeArray()->not->toBeEmpty();

    foreach ($manifest['icons'] as $icon) {
        $relativePath = ltrim((string) ($icon['src'] ?? ''), '/');
        expect($relativePath)->not->toBe('')
            ->and(file_exists(public_path($relativePath)))->toBeTrue();
    }
});
