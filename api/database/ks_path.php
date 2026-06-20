<?php

declare(strict_types=1);

use App\TagIndex;

/**
 * ks.txt dosya yolunu çözümler.
 *
 * Öncelik: CLI argümanı → KS_TXT_PATH (.env) → api/database/data/ks.txt → ~/Downloads/ks/ks.txt
 *
 * @return array{path: string, checked: list<string>}
 */
function resolve_ks_txt_path(?string $explicitPath = null): array
{
    if ($explicitPath !== null && trim($explicitPath) !== '') {
        return ['path' => $explicitPath, 'checked' => [$explicitPath]];
    }

    $checked = [];
    $envPath = trim((string) (getenv('KS_TXT_PATH') ?: ''));
    if ($envPath !== '') {
        $checked[] = $envPath;
        if (is_file($envPath)) {
            return ['path' => $envPath, 'checked' => $checked];
        }
    }

    $databaseDir = __DIR__;
    $candidates = [
        $databaseDir . '/data/ks.txt',
    ];

    $home = trim((string) (getenv('HOME') ?: getenv('USERPROFILE') ?: ''));
    if ($home !== '') {
        $candidates[] = $home . '/Downloads/ks/ks.txt';
        $candidates[] = $home . DIRECTORY_SEPARATOR . 'Downloads' . DIRECTORY_SEPARATOR . 'ks' . DIRECTORY_SEPARATOR . 'ks.txt';
    }

    foreach ($candidates as $candidate) {
        $checked[] = $candidate;
        if (is_file($candidate)) {
            return ['path' => $candidate, 'checked' => $checked];
        }
    }

    return ['path' => $databaseDir . '/data/ks.txt', 'checked' => $checked];
}

function format_ks_txt_not_found_message(string $path, array $checked): string
{
    $lines = [
        "ks.txt bulunamadı: $path",
        '',
        'Denenen yollar:',
    ];

    foreach ($checked as $candidate) {
        $lines[] = '  - ' . $candidate;
    }

    $lines[] = '';
    $lines[] = 'Çözüm: ks.txt dosyasını sunucuya yükleyin ve yol belirtin:';
    $lines[] = '  php api/database/sync_from_ks.php /tam/yol/ks/ks.txt';
    $lines[] = 'veya api/config/.env içine:';
    $lines[] = '  KS_TXT_PATH=/tam/yol/ks/ks.txt';

    return implode(PHP_EOL, $lines);
}

/**
 * @param array<string, int> $narratorTagsByKey
 * @param array<int, string> $narratorsById
 */
function resolve_narrator_tag_id(
    TagIndex $tagIndex,
    array $narratorTagsByKey,
    array $narratorsById,
    string $name,
    ?int $narratorId = null
): ?int {
    $key = $tagIndex->normalizeKey($name);
    if ($key !== '' && isset($narratorTagsByKey[$key])) {
        return $narratorTagsByKey[$key];
    }

    if ($key !== '') {
        foreach ($narratorTagsByKey as $norm => $tagId) {
            if (str_starts_with($norm, $key) || str_starts_with($key, $norm)) {
                return $tagId;
            }
        }
    }

    if ($narratorId !== null && isset($narratorsById[$narratorId])) {
        $norm = $tagIndex->normalizeKey($narratorsById[$narratorId]);
        if (isset($narratorTagsByKey[$norm])) {
            return $narratorTagsByKey[$norm];
        }
    }

    return null;
}

/**
 * @param list<array<string, mixed>> $tags
 * @return array{narratorTagsByKey: array<string, int>, collectionBookIds: array<int, true>}
 */
function build_narrator_tag_index(TagIndex $tagIndex, array $tags): array
{
    $narratorTagsByKey = [];
    $collectionBookIds = [];

    foreach ($tags as $tag) {
        $type = (string) ($tag['type'] ?? '');
        $id = (int) $tag['id'];
        if ($type === 'narrator') {
            $narratorTagsByKey[$tagIndex->normalizeKey((string) $tag['name'])] = $id;
        }
        if ($type === 'collection' || $type === 'book') {
            $collectionBookIds[$id] = true;
        }
    }

    return [
        'narratorTagsByKey' => $narratorTagsByKey,
        'collectionBookIds' => $collectionBookIds,
    ];
}
