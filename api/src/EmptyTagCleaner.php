<?php

declare(strict_types=1);

namespace App;

use PDO;

/**
 * Hadis bağlantısı olmayan nakleden, kitap ve koleksiyon etiketlerini temizler.
 */
final class EmptyTagCleaner
{
    public function __construct(
        private readonly PDO $pdo,
        private readonly ?string $exportDir = null,
    ) {
    }

    /**
     * @return array{
     *   narrators: list<array{id: int, name: string, slug: string}>,
     *   books: list<array{id: int, name: string, slug: string}>,
     *   collections: list<array{id: int, name: string, slug: string}>
     * }
     */
    public function findCandidates(): array
    {
        return [
            'narrators' => $this->fetchEmptyNarrators(),
            'books' => $this->fetchEmptyBooks(),
            'collections' => $this->fetchEmptyCollections(),
        ];
    }

    /**
     * @param array<string, mixed> $options
     * @return array{
     *   dry_run: bool,
     *   deleted_narrators: int,
     *   deleted_books: int,
     *   deleted_collections: int,
     *   samples: array{narrators: list<string>, books: list<string>, collections: list<string>}
     * }
     */
    public function run(array $options = []): array
    {
        $dryRun = ! empty($options['dry_run']);
        $candidates = $this->findCandidates();

        $summary = [
            'dry_run' => $dryRun,
            'deleted_narrators' => count($candidates['narrators']),
            'deleted_books' => count($candidates['books']),
            'deleted_collections' => count($candidates['collections']),
            'samples' => [
                'narrators' => array_slice(array_column($candidates['narrators'], 'name'), 0, 10),
                'books' => array_slice(array_column($candidates['books'], 'name'), 0, 10),
                'collections' => array_slice(array_column($candidates['collections'], 'name'), 0, 10),
            ],
        ];

        if ($dryRun || $summary['deleted_narrators'] + $summary['deleted_books'] + $summary['deleted_collections'] === 0) {
            return $summary;
        }

        $this->pdo->beginTransaction();

        try {
            $this->deleteByIds(array_column($candidates['narrators'], 'id'));
            $this->deleteByIds(array_column($candidates['books'], 'id'));
            $this->deleteByIds(array_column($candidates['collections'], 'id'));
            $this->pdo->commit();
        } catch (\Throwable $e) {
            $this->pdo->rollBack();
            throw $e;
        }

        CacheInvalidator::tags();
        $this->syncExports();

        return $summary;
    }

    /**
     * @return array{narrators: int, books: int, collections: int}
     */
    public function countCandidates(): array
    {
        $candidates = $this->findCandidates();

        return [
            'narrators' => count($candidates['narrators']),
            'books' => count($candidates['books']),
            'collections' => count($candidates['collections']),
        ];
    }

    /**
     * @return list<array{id: int, name: string, slug: string}>
     */
    private function fetchEmptyNarrators(): array
    {
        return $this->fetchEmptyTags("t.type = 'narrator'");
    }

    /**
     * @return list<array{id: int, name: string, slug: string}>
     */
    private function fetchEmptyBooks(): array
    {
        return $this->fetchEmptyTags(
            "t.type = 'book'",
            'AND NOT EXISTS (SELECT 1 FROM hadith_citations c WHERE c.book_tag_id = t.id)'
        );
    }

    /**
     * @return list<array{id: int, name: string, slug: string}>
     */
    private function fetchEmptyCollections(): array
    {
        $hidden = implode("','", TagFilters::HIDDEN_COLLECTION_SLUGS);

        return $this->fetchEmptyTags(
            "t.type = 'collection'",
            "AND NOT EXISTS (SELECT 1 FROM hadith_tags b WHERE b.parent_id = t.id)
             AND NOT EXISTS (SELECT 1 FROM hadith_citations c WHERE c.collection_tag_id = t.id)
             AND t.slug NOT IN ('{$hidden}')"
        );
    }

    /**
     * @return list<array{id: int, name: string, slug: string}>
     */
    private function fetchEmptyTags(string $typeCondition, string $extraCondition = ''): array
    {
        $sql = "SELECT t.id, t.name, t.slug
                FROM hadith_tags t
                WHERE {$typeCondition}
                  AND NOT EXISTS (SELECT 1 FROM hadith_tag_links l WHERE l.tag_id = t.id)
                  {$extraCondition}
                ORDER BY t.name ASC";

        $rows = $this->pdo->query($sql)->fetchAll(PDO::FETCH_ASSOC);

        return array_map(static function (array $row): array {
            return [
                'id' => (int) $row['id'],
                'name' => (string) $row['name'],
                'slug' => (string) $row['slug'],
            ];
        }, $rows);
    }

    /**
     * @param list<int> $ids
     */
    private function deleteByIds(array $ids): void
    {
        $ids = array_values(array_unique(array_filter(array_map('intval', $ids))));
        if ($ids === []) {
            return;
        }

        $placeholders = implode(',', array_fill(0, count($ids), '?'));
        $this->pdo->prepare("DELETE FROM hadith_tags WHERE id IN ($placeholders)")->execute($ids);
    }

    private function syncExports(): void
    {
        if ($this->exportDir === null || ! is_dir($this->exportDir)) {
            return;
        }

        $tags = $this->pdo->query('SELECT * FROM hadith_tags ORDER BY id ASC')->fetchAll(PDO::FETCH_ASSOC);
        file_put_contents(
            "{$this->exportDir}/hadith_tags.json",
            json_encode($tags, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT)
        );
    }
}
