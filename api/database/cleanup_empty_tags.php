<?php

declare(strict_types=1);

/**
 * Hadis bağlantısı olmayan nakleden, kitap ve koleksiyon etiketlerini temizler.
 *
 * Kullanım:
 *   php api/database/cleanup_empty_tags.php [--dry-run] [--apply-db]
 *
 * --dry-run   Yalnızca silinecek kayıtları listeler (varsayılan --apply-db yoksa)
 * --apply-db  MySQL'den siler ve export/hadith_tags.json dosyasını günceller
 */

require dirname(__DIR__) . '/vendor/autoload.php';
require __DIR__ . '/cli_helpers.php';

use App\Bootstrap;
use App\Database;
use App\EmptyTagCleaner;

Bootstrap::loadEnv(dirname(__DIR__) . '/config/.env');

if (! script_is_cli()) {
    script_abort('cleanup_empty_tags.php yalnızca CLI ile çalıştırılmalıdır.');
}

$args = array_slice($argv, 1);
$applyDb = in_array('--apply-db', $args, true);
$dryRun = in_array('--dry-run', $args, true) || ! $applyDb;

$pdo = Database::connection();
$cleaner = new EmptyTagCleaner($pdo, __DIR__ . '/exports');
$candidates = $cleaner->findCandidates();

script_output('Boş nakleden: ' . count($candidates['narrators']));
script_output('Boş kitap/bölüm: ' . count($candidates['books']));
script_output('Boş koleksiyon: ' . count($candidates['collections']));

foreach (['narrators' => 'Nakleden', 'books' => 'Kitap', 'collections' => 'Koleksiyon'] as $key => $label) {
    foreach ($candidates[$key] as $row) {
        script_output(sprintf('  [%s] #%d %s (%s)', $label, $row['id'], $row['name'], $row['slug']));
    }
}

$result = $cleaner->run(['dry_run' => $dryRun]);

if ($dryRun) {
    script_output('Önizleme modu — silme yapılmadı. Uygulamak için: --apply-db');
} else {
    script_output('Silinen nakleden: ' . $result['deleted_narrators']);
    script_output('Silinen kitap: ' . $result['deleted_books']);
    script_output('Silinen koleksiyon: ' . $result['deleted_collections']);
    script_output('hadith_tags.json güncellendi.');
}

script_success('Bitti.');
