<?php

declare(strict_types=1);

/**
 * Nakleden unvanlarını (honorific) düzeltir ve hadith_tags.description ile eşitler.
 *
 * Kullanım:
 *   php api/database/fix_narrator_honorifics.php [--apply-db] [--write-exports] [--dry-run]
 */

require dirname(__DIR__) . '/vendor/autoload.php';
require __DIR__ . '/cli_helpers.php';

use App\Bootstrap;
use App\Database;
use App\NarratorHonorificResolver;

Bootstrap::loadEnv(dirname(__DIR__) . '/config/.env');

if (!script_is_cli()) {
    script_abort('fix_narrator_honorifics.php yalnızca CLI ile çalıştırılmalıdır.');
}

$args = array_slice($argv, 1);
$applyDb = in_array('--apply-db', $args, true);
$writeExports = in_array('--write-exports', $args, true);
$dryRun = in_array('--dry-run', $args, true) || (! $applyDb && ! $writeExports);

$resolver = new NarratorHonorificResolver();
$exportDir = __DIR__ . '/exports';
$report = [
    'updated_narrators' => 0,
    'updated_tags' => 0,
    'cleared' => 0,
    'assigned_ra' => 0,
    'assigned_ranha' => 0,
    'samples' => [],
];

if ($applyDb) {
    $pdo = Database::connection();
    $narrators = $pdo->query('SELECT id, name, honorific FROM hadith_narrators ORDER BY id')->fetchAll(PDO::FETCH_ASSOC);
    $tags = $pdo->query("SELECT id, name, description FROM hadith_tags WHERE type = 'narrator'")->fetchAll(PDO::FETCH_ASSOC);
} else {
    $narrators = json_decode((string) file_get_contents("$exportDir/hadith_narrators.json"), true) ?: [];
    $tags = array_values(array_filter(
        json_decode((string) file_get_contents("$exportDir/hadith_tags.json"), true) ?: [],
        static fn (array $t): bool => ($t['type'] ?? '') === 'narrator'
    ));
    $pdo = null;
}

$updateNarrator = $pdo?->prepare('UPDATE hadith_narrators SET honorific = ? WHERE id = ?');
$updateTag = $pdo?->prepare("UPDATE hadith_tags SET description = ? WHERE id = ? AND type = 'narrator'");

foreach ($narrators as $narrator) {
    $id = (int) $narrator['id'];
    $name = (string) $narrator['name'];
    $old = isset($narrator['honorific']) ? (string) $narrator['honorific'] : null;
    if ($old === '') {
        $old = null;
    }

    $new = $resolver->resolve($name);
    if ($old === $new) {
        continue;
    }

    $report['updated_narrators']++;
    if ($new === null) {
        $report['cleared']++;
    } elseif ($new === '(r.a.)') {
        $report['assigned_ra']++;
    } elseif ($new === '(r.anha)') {
        $report['assigned_ranha']++;
    }

    if (count($report['samples']) < 25) {
        $report['samples'][] = [
            'id' => $id,
            'name' => $name,
            'old' => $old,
            'new' => $new,
        ];
    }

    if (! $dryRun && $updateNarrator !== null) {
        $updateNarrator->execute([$new, $id]);
    }
    $narrator['honorific'] = $new;
}

foreach ($tags as &$tag) {
    $name = (string) $tag['name'];
    $oldDesc = isset($tag['description']) ? (string) $tag['description'] : null;
    if ($oldDesc === '') {
        $oldDesc = null;
    }
    $new = $resolver->resolve($name);
    if ($oldDesc === $new) {
        continue;
    }

    $report['updated_tags']++;
    if (! $dryRun && $updateTag !== null) {
        $updateTag->execute([$new, (int) $tag['id']]);
    }
    $tag['description'] = $new;
}
unset($tag);

if ($writeExports && ! $dryRun && is_dir($exportDir)) {
    $allTags = json_decode((string) file_get_contents("$exportDir/hadith_tags.json"), true) ?: [];
    $tagDescById = [];
    foreach ($tags as $tag) {
        $tagDescById[(int) $tag['id']] = $tag['description'] ?? null;
    }
    foreach ($allTags as &$tagRow) {
        if (($tagRow['type'] ?? '') !== 'narrator') {
            continue;
        }
        $id = (int) $tagRow['id'];
        if (array_key_exists($id, $tagDescById)) {
            $tagRow['description'] = $tagDescById[$id];
        }
    }
    unset($tagRow);

    foreach ($narrators as &$narratorRow) {
        $narratorRow['honorific'] = $resolver->resolve((string) $narratorRow['name']);
    }
    unset($narratorRow);

    file_put_contents(
        "$exportDir/hadith_narrators.json",
        json_encode($narrators, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT)
    );
    file_put_contents(
        "$exportDir/hadith_tags.json",
        json_encode($allTags, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT)
    );
    script_output('Export JSON dosyaları güncellendi.');
}

if (! $dryRun && $pdo !== null && is_dir($exportDir) && $applyDb) {
    file_put_contents(
        "$exportDir/hadith_narrators.json",
        json_encode(
            $pdo->query('SELECT id, name, slug, honorific, created_at FROM hadith_narrators ORDER BY id')->fetchAll(PDO::FETCH_ASSOC),
            JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT
        )
    );
    file_put_contents(
        "$exportDir/hadith_tags.json",
        json_encode(
            $pdo->query('SELECT * FROM hadith_tags ORDER BY id')->fetchAll(PDO::FETCH_ASSOC),
            JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT
        )
    );
}

script_output($dryRun ? 'DRY RUN (değişiklik uygulanmadı)' : 'Uygulandı');
script_output('Güncellenen nakleden: ' . $report['updated_narrators']);
script_output('Güncellenen tag: ' . $report['updated_tags']);
script_output('Temizlenen (null): ' . $report['cleared']);
script_output('(r.a.): ' . $report['assigned_ra'] . ', (r.anha): ' . $report['assigned_ranha']);

foreach ($report['samples'] as $sample) {
    script_output(sprintf(
        '  #%d %s: %s → %s',
        $sample['id'],
        $sample['name'],
        $sample['old'] ?? 'null',
        $sample['new'] ?? 'null'
    ));
}

if ($dryRun) {
    script_output('');
    script_output('Uygulamak için: php api/database/fix_narrator_honorifics.php --apply-db');
}

script_success('Bitti.');
