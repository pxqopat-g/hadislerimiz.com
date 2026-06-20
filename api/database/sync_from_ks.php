<?php

declare(strict_types=1);

/**
 * ks.txt dosyasından hadis kaynaklarını onarır ve yapılandırılmış atıfları üretir.
 *
 * Kullanım:
 *   php api/database/sync_from_ks.php [ks.txt yolu] [--update-content] [--apply-db]
 *
 * Varsayılan ks yolu: KS_TXT_PATH (.env) veya api/database/data/ks.txt
 */

require dirname(__DIR__) . '/vendor/autoload.php';
require __DIR__ . '/cli_helpers.php';
require __DIR__ . '/ks_path.php';

use App\Bootstrap;
use App\Database;
use App\KsSyncService;

Bootstrap::loadEnv(dirname(__DIR__) . '/config/.env');

if (!script_is_cli()) {
    script_abort('sync_from_ks.php yalnızca CLI ile çalıştırılmalıdır.');
}

$args = array_slice($argv, 1);
$updateContent = in_array('--update-content', $args, true);
$applyDb = in_array('--apply-db', $args, true);
$ksPath = null;

foreach ($args as $arg) {
    if (str_starts_with($arg, '--')) {
        continue;
    }
    $ksPath = $arg;
    break;
}

if ($ksPath === null) {
    $resolved = resolve_ks_txt_path(null);
    $ksPath = $resolved['path'];
}

if (!is_file($ksPath)) {
    $resolved = resolve_ks_txt_path($ksPath);
    script_abort(format_ks_txt_not_found_message($ksPath, $resolved['checked']));
}

$exportDir = __DIR__ . '/exports';
if (!is_dir($exportDir)) {
    script_abort('exports/ klasörü bulunamadı.');
}

$service = new KsSyncService($exportDir);
$report = $service->sync($ksPath, $updateContent);

$reportPath = $exportDir . '/sync_report.json';
file_put_contents(
    $reportPath,
    json_encode($report, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT)
);

script_output('ks.txt senkron tamamlandı.');
script_output("Kaynak güncellenen: {$report['sources_updated']}");
script_output("Atıf: ok={$report['parse_ok']}, partial={$report['parse_partial']}, manual={$report['parse_manual']}");
script_output("Rapor: $reportPath");

if ($applyDb) {
    try {
        applyToDatabase($exportDir);
        script_output('MySQL güncellendi.');
    } catch (Throwable $e) {
        script_abort('MySQL güncelleme hatası: ' . $e->getMessage());
    }
}

script_success('Bitti.');

function applyToDatabase(string $exportDir): void
{
    $pdo = Database::connection();

    $migration = __DIR__ . '/migrations/001_hadith_citations.sql';
    if (is_file($migration)) {
        $sql = file_get_contents($migration);
        if ($sql !== false) {
            foreach (array_filter(array_map('trim', explode(';', $sql))) as $statement) {
                if ($statement === '' || str_starts_with($statement, '--')) {
                    continue;
                }
                try {
                    $pdo->exec($statement);
                } catch (\PDOException $e) {
                    if (!str_contains($e->getMessage(), 'Duplicate column')) {
                        throw $e;
                    }
                }
            }
        }
    }

    $hadiths = json_decode((string) file_get_contents("$exportDir/hadiths.json"), true) ?: [];
    $update = $pdo->prepare(
        'UPDATE hadiths SET content = ?, narrator = ?, source = ?, source_raw = ?, category_id = ?, narrator_id = ? WHERE id = ?'
    );
    foreach ($hadiths as $row) {
        $update->execute([
            $row['content'],
            $row['narrator'],
            $row['source'],
            $row['source_raw'] ?? $row['source'],
            $row['category_id'] ?? null,
            $row['narrator_id'] ?? null,
            $row['id'],
        ]);
    }

    $pdo->exec('TRUNCATE TABLE hadith_citations');
    $citations = json_decode((string) file_get_contents("$exportDir/hadith_citations.json"), true) ?: [];
    $insertCitation = $pdo->prepare(
        'INSERT INTO hadith_citations (id, hadith_id, sort_order, collection_tag_id, book_tag_id, bab_numbers, hadith_number, volume, page_start, page_end, raw_segment, editorial_note, parse_status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    foreach ($citations as $row) {
        if ($row['collection_tag_id'] === null) {
            continue;
        }
        $insertCitation->execute([
            $row['id'],
            $row['hadith_id'],
            $row['sort_order'],
            $row['collection_tag_id'],
            $row['book_tag_id'] ?? null,
            $row['bab_numbers'] ?? null,
            $row['hadith_number'] ?? null,
            $row['volume'] ?? null,
            $row['page_start'] ?? null,
            $row['page_end'] ?? null,
            $row['raw_segment'],
            $row['editorial_note'] ?? null,
            $row['parse_status'],
            date('Y-m-d H:i:s'),
        ]);
    }

    $pdo->exec('TRUNCATE TABLE hadith_tag_links');
    $links = json_decode((string) file_get_contents("$exportDir/hadith_tag_links.json"), true) ?: [];
    $insertLink = $pdo->prepare(
        'INSERT INTO hadith_tag_links (hadith_id, tag_id, is_primary, created_at) VALUES (?, ?, ?, ?)'
    );
    foreach ($links as $row) {
        $insertLink->execute([
            $row['hadith_id'],
            $row['tag_id'],
            (int) ($row['is_primary'] ?? false),
            date('Y-m-d H:i:s'),
        ]);
    }

    $tags = json_decode((string) file_get_contents("$exportDir/hadith_tags.json"), true) ?: [];
    $updateTag = $pdo->prepare('UPDATE hadith_tags SET hadith_count = ? WHERE id = ?');
    foreach ($tags as $tag) {
        $updateTag->execute([(int) ($tag['hadith_count'] ?? 0), $tag['id']]);
    }
}
