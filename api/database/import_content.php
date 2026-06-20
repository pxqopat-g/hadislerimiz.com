<?php

/**
 * JSON export dosyalarını MySQL'e import eder.
 * Kullanım: php api/database/import_content.php
 *
 * Önce: node scripts/export-supabase.mjs
 * Sonra: schema.sql çalıştırılmış olmalı
 */

declare(strict_types=1);

require dirname(__DIR__) . '/vendor/autoload.php';
require __DIR__ . '/cli_helpers.php';

use App\Bootstrap;
use App\Database;

Bootstrap::loadEnv(dirname(__DIR__) . '/config/.env');

$migration = __DIR__ . '/migrations/001_hadith_citations.sql';
if (is_file($migration)) {
    try {
        $pdoMigration = Database::connection();
        $sql = file_get_contents($migration);
        if ($sql !== false) {
            foreach (array_filter(array_map('trim', explode(';', $sql))) as $statement) {
                if ($statement === '' || str_starts_with($statement, '--')) {
                    continue;
                }
                try {
                    $pdoMigration->exec($statement);
                } catch (\PDOException $e) {
                    if (!str_contains($e->getMessage(), 'Duplicate column')) {
                        echo 'Migration uyarısı: ' . $e->getMessage() . "\n";
                    }
                }
            }
        }
    } catch (Throwable $e) {
        echo 'Migration atlandı: ' . $e->getMessage() . "\n";
    }
}

/**
 * MySQL slug UNIQUE kısıtı için çakışan slug'lara -{id} ekler.
 *
 * @param array<string, true> $usedSlugs
 */
function makeUniqueSlug(string $slug, int|string $id, array &$usedSlugs): string
{
    $base = trim($slug) !== '' ? trim($slug) : 'item-' . $id;

    if (!isset($usedSlugs[$base])) {
        $usedSlugs[$base] = true;
        return $base;
    }

    $unique = $base . '-' . $id;
    $usedSlugs[$unique] = true;
    return $unique;
}

if (!script_is_cli()) {
    script_abort('import_content.php yalnızca CLI ile çalıştırılmalıdır: php import_content.php');
}

$exportDir = __DIR__ . '/exports';
if (!is_dir($exportDir)) {
    script_abort('exports/ klasörü bulunamadı. Önce export-supabase.mjs çalıştırın.');
}

$pdo = Database::connection();
$pdo->exec('SET FOREIGN_KEY_CHECKS = 0');

$order = [
    'hadith_narrators',
    'hadith_categories',
    'hadiths',
    'hadiths_categories',
    'hadith_tags',
    'hadith_citations',
    'hadith_tag_links',
    'surahs',
    'verses',
    'religious_dates',
];

$insertMap = [
    'hadith_narrators' => 'INSERT INTO hadith_narrators (id, name, slug, honorific, created_at) VALUES (?, ?, ?, ?, ?)',
    'hadith_categories' => 'INSERT INTO hadith_categories (id, name, slug, parent_id, hadith_count, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    'hadiths' => 'INSERT INTO hadiths (id, content, narrator, source, source_raw, category_id, narrator_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    'hadiths_categories' => 'INSERT INTO hadiths_categories (hadith_id, category_id) VALUES (?, ?)',
    'hadith_tags' => 'INSERT INTO hadith_tags (id, name, slug, type, parent_id, hadith_count, description, era, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    'hadith_citations' => 'INSERT INTO hadith_citations (id, hadith_id, sort_order, collection_tag_id, book_tag_id, bab_numbers, hadith_number, volume, page_start, page_end, raw_segment, editorial_note, parse_status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    'hadith_tag_links' => 'INSERT INTO hadith_tag_links (hadith_id, tag_id, is_primary, created_at) VALUES (?, ?, ?, ?)',
    'surahs' => 'INSERT INTO surahs (id, name, arabic_name, verse_count) VALUES (?, ?, ?, ?)',
    'verses' => 'INSERT INTO verses (id, surah_id, number, arabic) VALUES (?, ?, ?, ?)',
    'religious_dates' => 'INSERT INTO religious_dates (id, hijri_date, hijri_start, hijri_end, gregorian_date, start_date, end_date, name, year, type) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
];

foreach ($order as $table) {
    $file = "$exportDir/$table.json";
    if (!is_file($file)) {
        echo "Atlanıyor: $table.json yok\n";
        continue;
    }

    $rows = json_decode(file_get_contents($file), true);
    if (!is_array($rows)) {
        echo "Hata: $table.json geçersiz JSON\n";
        continue;
    }

    $pdo->exec("TRUNCATE TABLE $table");
    $sql = $insertMap[$table];
    $stmt = $pdo->prepare($sql);
    $usedSlugs = [];
    $slugFixCount = 0;

    foreach ($rows as $row) {
        switch ($table) {
            case 'hadith_narrators':
                $slug = makeUniqueSlug((string) ($row['slug'] ?? ''), $row['id'], $usedSlugs);
                if ($slug !== ($row['slug'] ?? '')) {
                    $slugFixCount++;
                }
                $stmt->execute([
                    $row['id'], $row['name'], $slug,
                    $row['honorific'] ?? null,
                    $row['created_at'] ?? date('Y-m-d H:i:s'),
                ]);
                break;
            case 'hadith_categories':
                $slug = makeUniqueSlug((string) ($row['slug'] ?? ''), $row['id'], $usedSlugs);
                if ($slug !== ($row['slug'] ?? '')) {
                    $slugFixCount++;
                }
                $stmt->execute([
                    $row['id'], $row['name'], $slug,
                    $row['parent_id'] ?? null,
                    $row['hadith_count'] ?? 0,
                    $row['created_at'] ?? date('Y-m-d H:i:s'),
                ]);
                break;
            case 'hadiths':
                $sourceRaw = $row['source_raw'] ?? $row['source'];
                $stmt->execute([
                    $row['id'], $row['content'], $row['narrator'], $row['source'],
                    $sourceRaw,
                    $row['category_id'] ?? null,
                    $row['narrator_id'] ?? null,
                    $row['created_at'] ?? date('Y-m-d H:i:s'),
                ]);
                break;
            case 'hadiths_categories':
                $stmt->execute([$row['hadith_id'], $row['category_id']]);
                break;
            case 'hadith_tags':
                $slug = makeUniqueSlug((string) ($row['slug'] ?? ''), $row['id'], $usedSlugs);
                if ($slug !== ($row['slug'] ?? '')) {
                    $slugFixCount++;
                }
                $stmt->execute([
                    $row['id'], $row['name'], $slug, $row['type'],
                    $row['parent_id'] ?? null,
                    $row['hadith_count'] ?? 0,
                    $row['description'] ?? null,
                    $row['era'] ?? null,
                    $row['created_at'] ?? date('Y-m-d H:i:s'),
                ]);
                break;
            case 'hadith_tag_links':
                $stmt->execute([
                    $row['hadith_id'], $row['tag_id'],
                    (int) ($row['is_primary'] ?? false),
                    $row['created_at'] ?? date('Y-m-d H:i:s'),
                ]);
                break;
            case 'hadith_citations':
                if (empty($row['collection_tag_id'])) {
                    break;
                }
                $stmt->execute([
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
                    $row['parse_status'] ?? 'ok',
                    $row['created_at'] ?? date('Y-m-d H:i:s'),
                ]);
                break;
            case 'surahs':
                $stmt->execute([$row['id'], $row['name'], $row['arabic_name'], $row['verse_count']]);
                break;
            case 'verses':
                $stmt->execute([$row['id'], $row['surah_id'], $row['number'], $row['arabic']]);
                if (!empty($row['turkish'])) {
                    $vt = $pdo->prepare(
                        'INSERT IGNORE INTO verse_translations (translation_id, verse_id, text)
                         SELECT id, ?, ? FROM quran_translations WHERE slug = ? LIMIT 1'
                    );
                    $vt->execute([$row['id'], $row['turkish'], 'tr.diyanet']);
                }
                break;
            case 'religious_dates':
                $gregorian = $row['gregorian_date'];
                $hijri = $row['hijri_date'];
                $stmt->execute([
                    $row['id'],
                    $hijri,
                    $row['hijri_start'] ?? $hijri,
                    $row['hijri_end'] ?? $hijri,
                    $gregorian,
                    $row['start_date'] ?? $gregorian,
                    $row['end_date'] ?? $gregorian,
                    $row['name'],
                    $row['year'],
                    $row['type'],
                ]);
                break;
        }
    }

    $line = "$table: " . count($rows) . " kayıt import edildi";
    if ($slugFixCount > 0) {
        $line .= " ($slugFixCount slug benzersizleştirildi)";
    }
    echo $line . "\n";
}

$pdo->exec('SET FOREIGN_KEY_CHECKS = 1');
echo "Import tamamlandı.\n";
