<?php

declare(strict_types=1);

namespace App;

use PDO;

/**
 * ks.txt senkron export dosyalarını MySQL'e uygular.
 */
final class KsSyncDatabaseApplier
{
    public function __construct(
        private readonly PDO $pdo,
        private readonly string $exportDir,
    ) {
    }

    public function apply(): void
    {
        $migration = dirname(__DIR__) . '/database/migrations/001_hadith_citations.sql';
        if (is_file($migration)) {
            $sql = file_get_contents($migration);
            if ($sql !== false) {
                foreach (array_filter(array_map('trim', explode(';', $sql))) as $statement) {
                    if ($statement === '' || str_starts_with($statement, '--')) {
                        continue;
                    }
                    try {
                        $this->pdo->exec($statement);
                    } catch (\PDOException $e) {
                        if (! str_contains($e->getMessage(), 'Duplicate column')) {
                            throw $e;
                        }
                    }
                }
            }
        }

        $hadiths = json_decode((string) file_get_contents("{$this->exportDir}/hadiths.json"), true) ?: [];
        $update = $this->pdo->prepare(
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

        $this->pdo->exec('TRUNCATE TABLE hadith_citations');
        $citations = json_decode((string) file_get_contents("{$this->exportDir}/hadith_citations.json"), true) ?: [];
        $insertCitation = $this->pdo->prepare(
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

        $this->pdo->exec('TRUNCATE TABLE hadith_tag_links');
        $links = json_decode((string) file_get_contents("{$this->exportDir}/hadith_tag_links.json"), true) ?: [];
        $insertLink = $this->pdo->prepare(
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

        $tags = json_decode((string) file_get_contents("{$this->exportDir}/hadith_tags.json"), true) ?: [];
        $updateTag = $this->pdo->prepare('UPDATE hadith_tags SET hadith_count = ? WHERE id = ?');
        foreach ($tags as $tag) {
            $updateTag->execute([(int) ($tag['hadith_count'] ?? 0), $tag['id']]);
        }
    }
}
