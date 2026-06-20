<?php

declare(strict_types=1);

namespace App;

use PDO;

final class CitationHelper
{
    /**
     * @return list<array<string, mixed>>
     */
    public static function forHadith(PDO $pdo, int $hadithId): array
    {
        $stmt = $pdo->prepare(
            'SELECT c.*,
                    col.name AS collection_name,
                    col.slug AS collection_slug,
                    bk.name AS book_name,
                    bk.slug AS book_slug
             FROM hadith_citations c
             INNER JOIN hadith_tags col ON col.id = c.collection_tag_id
             LEFT JOIN hadith_tags bk ON bk.id = c.book_tag_id
             WHERE c.hadith_id = ?
             ORDER BY c.sort_order ASC, c.id ASC'
        );
        $stmt->execute([$hadithId]);

        return array_map([self::class, 'mapRow'], $stmt->fetchAll(PDO::FETCH_ASSOC));
    }

    /**
     * @param list<int> $hadithIds
     * @return array<int, list<array<string, mixed>>>
     */
    public static function forHadithIds(PDO $pdo, array $hadithIds): array
    {
        $hadithIds = array_values(array_unique(array_filter(array_map('intval', $hadithIds))));
        if ($hadithIds === []) {
            return [];
        }

        $placeholders = implode(',', array_fill(0, count($hadithIds), '?'));
        $stmt = $pdo->prepare(
            "SELECT c.*,
                    col.name AS collection_name,
                    col.slug AS collection_slug,
                    bk.name AS book_name,
                    bk.slug AS book_slug
             FROM hadith_citations c
             INNER JOIN hadith_tags col ON col.id = c.collection_tag_id
             LEFT JOIN hadith_tags bk ON bk.id = c.book_tag_id
             WHERE c.hadith_id IN ($placeholders)
             ORDER BY c.hadith_id ASC, c.sort_order ASC, c.id ASC"
        );
        $stmt->execute($hadithIds);

        $byHadith = [];
        foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $row) {
            $hid = (int) $row['hadith_id'];
            $byHadith[$hid][] = self::mapRow($row);
        }

        return $byHadith;
    }

    /**
     * @param array<string, mixed> $row
     * @return array<string, mixed>
     */
    public static function mapRow(array $row): array
    {
        return [
            'id' => (int) $row['id'],
            'sort_order' => (int) $row['sort_order'],
            'collection_name' => $row['collection_name'],
            'collection_slug' => $row['collection_slug'],
            'book_name' => $row['book_name'] ?? null,
            'book_slug' => $row['book_slug'] ?? null,
            'bab_numbers' => $row['bab_numbers'] ?? null,
            'hadith_number' => $row['hadith_number'] ?? null,
            'volume' => isset($row['volume']) ? (int) $row['volume'] : null,
            'page_start' => isset($row['page_start']) ? (int) $row['page_start'] : null,
            'page_end' => isset($row['page_end']) ? (int) $row['page_end'] : null,
            'raw_segment' => $row['raw_segment'],
            'editorial_note' => $row['editorial_note'] ?? null,
            'parse_status' => $row['parse_status'],
            'label' => self::buildLabel($row),
        ];
    }

    /**
     * @param array<string, mixed> $row
     */
    public static function buildLabel(array $row): string
    {
        $parts = [];
        $collection = (string) ($row['collection_name'] ?? '');
        if ($collection !== '') {
            $parts[] = $collection;
        }

        $book = (string) ($row['book_name'] ?? '');
        $bab = (string) ($row['bab_numbers'] ?? '');
        if ($book !== '') {
            $parts[] = trim($book . ($bab !== '' ? ' ' . $bab : ''));
        } elseif ($bab !== '') {
            $parts[] = $bab;
        }

        $ref = '';
        if (!empty($row['hadith_number'])) {
            $ref = '(' . $row['hadith_number'] . ')';
        } elseif (!empty($row['volume']) && !empty($row['page_start'])) {
            $ref = '(' . $row['volume'] . ', ' . $row['page_start'];
            if (!empty($row['page_end']) && (int) $row['page_end'] !== (int) $row['page_start']) {
                $ref .= '-' . $row['page_end'];
            }
            $ref .= ')';
        }

        $label = implode(', ', $parts);
        if ($ref !== '') {
            $label = $label !== '' ? $label . ' ' . $ref : $ref;
        }

        return $label !== '' ? $label : (string) ($row['raw_segment'] ?? '');
    }
}
