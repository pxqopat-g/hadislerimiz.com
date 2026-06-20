<?php

declare(strict_types=1);

/**
 * Bot prerender giris noktasi.
 *
 * .htaccess yalnizca arama/sosyal medya botlarini bu dosyaya yonlendirir.
 * Gercek kullanicilar index.html (SPA) almaya devam eder.
 *
 * api/ klasoru httpdocs ile ayni proje kokunun altinda olmali. Sunucu dizin
 * yapisi farkliysa asagidaki aday yollar genisletilebilir.
 */

use App\Bootstrap;
use App\Database;
use App\Prerenderer;

$apiDirCandidates = [
    dirname(__DIR__) . '/api',
    dirname(__DIR__, 2) . '/api',
    __DIR__ . '/api',
];

$apiDir = null;
foreach ($apiDirCandidates as $candidate) {
    if (is_file($candidate . '/vendor/autoload.php')) {
        $apiDir = $candidate;
        break;
    }
}

$templatePath = __DIR__ . '/index.html';

// API bulunamazsa veya sablon yoksa: SPA fallback (asla bos sayfa dondurme).
if ($apiDir === null || ! is_file($templatePath)) {
    serve_fallback($templatePath);
}

require $apiDir . '/vendor/autoload.php';

Bootstrap::loadEnv($apiDir . '/config/.env');

$uri = $_SERVER['REQUEST_URI'] ?? '/';
$path = parse_url($uri, PHP_URL_PATH);
$path = '/' . trim((string) ($path ?? '/'), '/');

$cacheDir = $apiDir . '/cache/prerender';
$cacheTtl = 21600; // 6 saat
$cacheFile = $cacheDir . '/' . sha1($path) . '.html';

// Cache HIT
if (is_file($cacheFile) && (time() - (int) filemtime($cacheFile)) < $cacheTtl) {
    header('Content-Type: text/html; charset=utf-8');
    header('X-Prerender-Cache: HIT');
    readfile($cacheFile);
    exit;
}

try {
    $template = (string) file_get_contents($templatePath);
    $renderer = new Prerenderer(Database::connection(), $template);
    $result = $renderer->render($uri);
} catch (Throwable $e) {
    serve_fallback($templatePath);
}

if (isset($result['redirect'])) {
    header('Location: ' . $result['redirect'], true, 301);
    exit;
}

$status = (int) ($result['status'] ?? 200);
$body = (string) ($result['body'] ?? '');

http_response_code($status);
header('Content-Type: text/html; charset=utf-8');
header('X-Prerender-Cache: MISS');

// Yalnizca basarili sayfalari cache'le.
if ($status === 200 && $body !== '') {
    if (! is_dir($cacheDir)) {
        @mkdir($cacheDir, 0775, true);
    }
    if (is_dir($cacheDir) && is_writable($cacheDir)) {
        @file_put_contents($cacheFile, $body, LOCK_EX);
    }
}

echo $body;
exit;

/**
 * Render edilemezse ham SPA sablonunu dondur (bot bos sayfa gormesin).
 */
function serve_fallback(string $templatePath): never
{
    header('Content-Type: text/html; charset=utf-8');
    header('X-Prerender-Cache: BYPASS');
    if (is_file($templatePath)) {
        readfile($templatePath);
    }
    exit;
}
