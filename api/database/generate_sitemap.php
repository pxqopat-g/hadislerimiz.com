<?php

declare(strict_types=1);

/**
 * SEO sitemap ve robots.txt dosyalarını üretir.
 *
 * Kullanım:
 *   php api/database/generate_sitemap.php
 */

require dirname(__DIR__) . '/vendor/autoload.php';
require __DIR__ . '/cli_helpers.php';

use App\Bootstrap;
use App\Database;
use App\SitemapGenerator;

Bootstrap::loadEnv(dirname(__DIR__) . '/config/.env');

if (! script_is_cli()) {
    script_abort('generate_sitemap.php yalnızca CLI ile çalıştırılmalıdır.');
}

$exportDir = __DIR__ . '/exports';
$projectRoot = dirname(__DIR__, 2);
$outputDir = $projectRoot . '/httpdocs';

if (! is_dir($exportDir)) {
    script_abort('exports/ klasörü bulunamadı.');
}

if (! is_dir($outputDir)) {
    script_abort('httpdocs/ klasörü bulunamadı. Önce npm run build çalıştırın.');
}

$pdo = null;
try {
    $pdo = Database::connection();
} catch (\Throwable $e) {
    script_output('Uyari: veritabanina baglanilamadi, lastmod icin JSON created_at kullanilacak.');
}

$generator = new SitemapGenerator($exportDir, $pdo);
$stats = $generator->generate($outputDir);
script_output("Yazıldı: $outputDir");

$robots = <<<'TXT'
User-agent: *
Allow: /

Disallow: /admin
Disallow: /giris
Disallow: /favorilerim
Disallow: /gecmisim
Disallow: /sifremi-unuttum
Disallow: /sifre-sifirla
Disallow: /dogrula
Disallow: /eposta-degistir
Disallow: /arama

Sitemap: https://www.hadislerimiz.com/sitemap.xml
TXT;

file_put_contents($outputDir . '/robots.txt', $robots . "\n");

script_output('Sitemap istatistikleri:');
script_output('  Statik sayfa: ' . $stats['static']);
script_output('  Hadis: ' . $stats['hadiths']);
script_output('  Kategori: ' . $stats['categories']);
script_output('  Kaynak/nakleden: ' . $stats['tags']);
script_output('  Blog: ' . ($stats['blog'] ?? 0));
script_output('  Toplam URL: ' . $stats['total']);
script_success('Bitti.');
