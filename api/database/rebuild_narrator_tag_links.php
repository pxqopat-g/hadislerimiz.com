<?php

declare(strict_types=1);

/**
 * Nakleden tag linklerini yeniden oluşturur. Kaynak (collection/book) linklerini korur.
 *
 * Kullanım:
 *   php api/database/rebuild_narrator_tag_links.php [--apply-db]
 *
 * Sunucuda --apply-db ile çalıştırın; veriyi doğrudan MySQL'den okur.
 */

require dirname(__DIR__) . '/vendor/autoload.php';
require __DIR__ . '/cli_helpers.php';
require __DIR__ . '/ks_path.php';

use App\Bootstrap;
use App\Database;
use App\TagIndex;

Bootstrap::loadEnv(dirname(__DIR__) . '/config/.env');

if (!script_is_cli()) {
    script_abort('rebuild_narrator_tag_links.php yalnızca CLI ile çalıştırılmalıdır.');
}

$applyDb = in_array('--apply-db', array_slice($argv, 1), true);
$exportDir = __DIR__ . '/exports';

if ($applyDb) {
    rebuildFromDatabase($exportDir);
    script_success('Bitti.');
}

rebuildFromExports($exportDir);
script_success('Bitti.');

function rebuildFromDatabase(string $exportDir): void
{
    $pdo = Database::connection();

    $tags = $pdo->query('SELECT * FROM hadith_tags')->fetchAll(PDO::FETCH_ASSOC);
    $tagIndex = new TagIndex($tags);
    ['narratorTagsByKey' => $narratorTagsByKey, 'collectionBookIds' => $collectionBookIds] = build_narrator_tag_index($tagIndex, $tags);

    $narratorTagCount = count($narratorTagsByKey);
    script_output("MySQL'den okundu: $narratorTagCount nakleden etiketi.");

    if ($narratorTagCount === 0) {
        script_abort(
            'hadith_tags tablosunda type=narrator kaydı yok. Önce import_content.php çalıştırın.'
        );
    }

    $narratorsById = [];
    foreach ($pdo->query('SELECT id, name FROM hadith_narrators')->fetchAll(PDO::FETCH_ASSOC) as $row) {
        $narratorsById[(int) $row['id']] = (string) $row['name'];
    }

    /** @var array<string, true> $linkKeys */
    $linkKeys = [];
    $tagLinks = [];

    $existingLinks = $pdo->query(
        'SELECT l.hadith_id, l.tag_id, l.is_primary, l.created_at
         FROM hadith_tag_links l
         INNER JOIN hadith_tags t ON t.id = l.tag_id
         WHERE t.type IN (\'collection\', \'book\')'
    )->fetchAll(PDO::FETCH_ASSOC);

    foreach ($existingLinks as $link) {
        appendTagLinkRow($tagLinks, $linkKeys, $link);
    }

    $matched = 0;
    $unmatched = 0;

    $hadithStmt = $pdo->query('SELECT id, narrator, narrator_id FROM hadiths ORDER BY id ASC');
    while ($row = $hadithStmt->fetch(PDO::FETCH_ASSOC)) {
        $hadithId = (int) $row['id'];
        $name = trim((string) ($row['narrator'] ?? ''));
        $narratorId = isset($row['narrator_id']) ? (int) $row['narrator_id'] : null;

        if ($name === '' && ($narratorId === null || !isset($narratorsById[$narratorId]))) {
            $unmatched++;
            continue;
        }

        $tagId = resolve_narrator_tag_id(
            $tagIndex,
            $narratorTagsByKey,
            $narratorsById,
            $name !== '' ? $name : $narratorsById[$narratorId],
            $narratorId
        );

        if ($tagId === null) {
            $unmatched++;
            continue;
        }

        $key = $hadithId . ':' . $tagId;
        if (isset($linkKeys[$key])) {
            continue;
        }

        $linkKeys[$key] = true;
        $tagLinks[] = [
            'hadith_id' => $hadithId,
            'tag_id' => $tagId,
            'is_primary' => false,
            'created_at' => date('c'),
        ];
        $matched++;
    }

    $narratorTagIds = array_values(array_unique(array_values($narratorTagsByKey)));
    if ($narratorTagIds !== []) {
        $placeholders = implode(',', array_fill(0, count($narratorTagIds), '?'));
        $pdo->prepare("DELETE FROM hadith_tag_links WHERE tag_id IN ($placeholders)")->execute($narratorTagIds);
    }

    $insert = $pdo->prepare(
        'INSERT IGNORE INTO hadith_tag_links (hadith_id, tag_id, is_primary, created_at) VALUES (?, ?, ?, ?)'
    );
    foreach ($tagLinks as $link) {
        if (!isset($narratorTagsByKey) || !in_array((int) $link['tag_id'], $narratorTagIds, true)) {
            continue;
        }
        $insert->execute([
            $link['hadith_id'],
            $link['tag_id'],
            (int) ($link['is_primary'] ?? false),
            date('Y-m-d H:i:s'),
        ]);
    }

    /** @var array<int, array<int, true>> $counts */
    $counts = [];
    foreach ($pdo->query('SELECT hadith_id, tag_id FROM hadith_tag_links')->fetchAll(PDO::FETCH_ASSOC) as $link) {
        $counts[(int) $link['tag_id']][(int) $link['hadith_id']] = true;
    }

    $updateTag = $pdo->prepare('UPDATE hadith_tags SET hadith_count = ? WHERE id = ?');
    foreach ($tags as $tag) {
        $tagId = (int) $tag['id'];
        $count = isset($counts[$tagId]) ? count($counts[$tagId]) : 0;
        $updateTag->execute([$count, $tagId]);
        $tag['hadith_count'] = $count;
    }

    $emptyCollections = $pdo->query(
        "SELECT id, name FROM hadith_tags WHERE type = 'collection' AND hadith_count = 0"
    )->fetchAll(PDO::FETCH_ASSOC);
    if ($emptyCollections !== []) {
        $ids = array_column($emptyCollections, 'id');
        $ph = implode(',', array_fill(0, count($ids), '?'));
        $pdo->prepare("DELETE FROM hadith_tags WHERE id IN ($ph)")->execute($ids);
        script_output('Silinen boş koleksiyon: ' . count($emptyCollections));
    }

    script_output("Nakleden linkleri: $matched hadis eşleşti, $unmatched eşleşmedi.");
    script_output('Toplam tag link: ' . count($tagLinks));
    script_output('MySQL güncellendi.');

    if (is_dir($exportDir)) {
        writeExportJson($exportDir, $tagLinks, $tags, $pdo);
    }
}

function rebuildFromExports(string $exportDir): void
{
    if (!is_dir($exportDir)) {
        script_abort('exports/ klasörü bulunamadı.');
    }

    $hadiths = json_decode((string) file_get_contents("$exportDir/hadiths.json"), true) ?: [];
    $tags = json_decode((string) file_get_contents("$exportDir/hadith_tags.json"), true) ?: [];
    $narrators = json_decode((string) file_get_contents("$exportDir/hadith_narrators.json"), true) ?: [];
    $existingLinks = json_decode((string) file_get_contents("$exportDir/hadith_tag_links.json"), true) ?: [];

    $tagIndex = new TagIndex($tags);
    ['narratorTagsByKey' => $narratorTagsByKey, 'collectionBookIds' => $collectionBookIds] = build_narrator_tag_index($tagIndex, $tags);

    script_output('Export\'tan okundu: ' . count($narratorTagsByKey) . ' nakleden etiketi.');

    if ($narratorTagsByKey === []) {
        script_abort(
            'exports/hadith_tags.json içinde type=narrator yok. Sunucuda --apply-db kullanın veya export dosyalarını güncelleyin.'
        );
    }

    $narratorsById = [];
    foreach ($narrators as $narrator) {
        $narratorsById[(int) $narrator['id']] = (string) $narrator['name'];
    }

    /** @var array<string, true> $linkKeys */
    $linkKeys = [];
    $tagLinks = [];
    $matched = 0;
    $unmatched = 0;

    foreach ($existingLinks as $link) {
        $tagId = (int) $link['tag_id'];
        if (!isset($collectionBookIds[$tagId])) {
            continue;
        }
        appendTagLinkRow($tagLinks, $linkKeys, $link);
    }

    foreach ($hadiths as $hadith) {
        $hadithId = (int) $hadith['id'];
        $name = trim((string) ($hadith['narrator'] ?? ''));
        $narratorId = isset($hadith['narrator_id']) ? (int) $hadith['narrator_id'] : null;

        if ($name === '' && ($narratorId === null || !isset($narratorsById[$narratorId]))) {
            $unmatched++;
            continue;
        }

        $tagId = resolve_narrator_tag_id(
            $tagIndex,
            $narratorTagsByKey,
            $narratorsById,
            $name !== '' ? $name : $narratorsById[$narratorId],
            $narratorId
        );

        if ($tagId === null) {
            $unmatched++;
            continue;
        }

        $key = $hadithId . ':' . $tagId;
        if (isset($linkKeys[$key])) {
            continue;
        }

        $linkKeys[$key] = true;
        $tagLinks[] = [
            'hadith_id' => $hadithId,
            'tag_id' => $tagId,
            'is_primary' => false,
            'created_at' => date('c'),
        ];
        $matched++;
    }

    /** @var array<int, array<int, true>> $counts */
    $counts = [];
    foreach ($tagLinks as $link) {
        $counts[(int) $link['tag_id']][(int) $link['hadith_id']] = true;
    }

    foreach ($tags as &$tag) {
        $tagId = (int) $tag['id'];
        $tag['hadith_count'] = isset($counts[$tagId]) ? count($counts[$tagId]) : 0;
    }
    unset($tag);

    $tags = array_values(array_filter(
        $tags,
        static fn (array $tag): bool => !(
            ($tag['type'] ?? '') === 'collection' && (int) ($tag['hadith_count'] ?? 0) === 0
        )
    ));

    file_put_contents(
        "$exportDir/hadith_tag_links.json",
        json_encode($tagLinks, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT)
    );
    file_put_contents(
        "$exportDir/hadith_tags.json",
        json_encode($tags, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT)
    );

    script_output("Nakleden linkleri: $matched hadis eşleşti, $unmatched eşleşmedi.");
    script_output('Toplam tag link: ' . count($tagLinks));
}

/**
 * @param list<array<string, mixed>> $tagLinks
 * @param array<string, true> $linkKeys
 * @param array<string, mixed> $link
 */
function appendTagLinkRow(array &$tagLinks, array &$linkKeys, array $link): void
{
    $hadithId = (int) $link['hadith_id'];
    $tagId = (int) $link['tag_id'];
    $key = $hadithId . ':' . $tagId;
    if (isset($linkKeys[$key])) {
        return;
    }

    $linkKeys[$key] = true;
    $tagLinks[] = [
        'hadith_id' => $hadithId,
        'tag_id' => $tagId,
        'is_primary' => (bool) ($link['is_primary'] ?? false),
        'created_at' => $link['created_at'] ?? date('c'),
    ];
}

/**
 * @param list<array<string, mixed>> $tagLinks
 * @param list<array<string, mixed>> $tags
 */
function writeExportJson(string $exportDir, array $tagLinks, array $tags, PDO $pdo): void
{
    $allLinks = $pdo->query('SELECT hadith_id, tag_id, is_primary, created_at FROM hadith_tag_links')->fetchAll(PDO::FETCH_ASSOC);
    $allTags = $pdo->query('SELECT * FROM hadith_tags')->fetchAll(PDO::FETCH_ASSOC);

    file_put_contents(
        "$exportDir/hadith_tag_links.json",
        json_encode($allLinks, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT)
    );
    file_put_contents(
        "$exportDir/hadith_tags.json",
        json_encode($allTags, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT)
    );
}
