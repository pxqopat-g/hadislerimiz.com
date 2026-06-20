<?php

declare(strict_types=1);

namespace App;

use PDO;

final class HadithEnricher
{
    /**
     * @param list<array<string, mixed>> $hadiths
     */
    public static function attachMeta(PDO $pdo, array &$hadiths): void
    {
        if ($hadiths === []) {
            return;
        }

        $ids = array_map(static fn (array $h): int => (int) $h['id'], $hadiths);
        $slugs = self::narratorSlugsForHadithIds($pdo, $ids);
        $citations = CitationHelper::forHadithIds($pdo, $ids);

        foreach ($hadiths as &$hadith) {
            $id = (int) $hadith['id'];
            $hadith['narrator_slug'] = $slugs[$id] ?? null;
            $hadith['citations'] = $citations[$id] ?? [];
        }
        unset($hadith);
    }

    /**
     * @param list<int> $hadithIds
     * @return array<int, string>
     */
    public static function narratorSlugsForHadithIds(PDO $pdo, array $hadithIds): array
    {
        $hadithIds = array_values(array_unique(array_filter(array_map('intval', $hadithIds))));
        if ($hadithIds === []) {
            return [];
        }

        $placeholders = implode(',', array_fill(0, count($hadithIds), '?'));
        $stmt = $pdo->prepare(
            "SELECT l.hadith_id, t.slug
             FROM hadith_tag_links l
             INNER JOIN hadith_tags t ON t.id = l.tag_id AND t.type = 'narrator'
             WHERE l.hadith_id IN ($placeholders)"
        );
        $stmt->execute($hadithIds);

        $map = [];
        foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $row) {
            $map[(int) $row['hadith_id']] = $row['slug'];
        }

        return $map;
    }

    public static function narratorSlugForHadith(PDO $pdo, int $hadithId): ?string
    {
        $map = self::narratorSlugsForHadithIds($pdo, [$hadithId]);

        return $map[$hadithId] ?? null;
    }
}
