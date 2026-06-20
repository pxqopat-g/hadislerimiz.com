<?php

declare(strict_types=1);

namespace App;

use PDO;

require_once dirname(__DIR__) . '/database/ks_path.php';

/**
 * Nakleden tag linklerini MySQL'den yeniden oluşturur.
 */
final class NarratorTagLinkRebuilder
{
    public function __construct(
        private readonly PDO $pdo,
        private readonly string $exportDir,
    ) {
    }

    /**
     * @return array{matched: int, unmatched: int, total_links: int, removed_empty_collections: int}
     */
    public function rebuildFromDatabase(): array
    {
        $tags = $this->pdo->query('SELECT * FROM hadith_tags')->fetchAll(PDO::FETCH_ASSOC);
        $tagIndex = new TagIndex($tags);
        ['narratorTagsByKey' => $narratorTagsByKey, 'collectionBookIds' => $collectionBookIds] = build_narrator_tag_index($tagIndex, $tags);

        if ($narratorTagsByKey === []) {
            throw new \RuntimeException(
                'hadith_tags tablosunda type=narrator kaydı yok. Önce import_content.php çalıştırın.'
            );
        }

        $narratorsById = [];
        foreach ($this->pdo->query('SELECT id, name FROM hadith_narrators')->fetchAll(PDO::FETCH_ASSOC) as $row) {
            $narratorsById[(int) $row['id']] = (string) $row['name'];
        }

        /** @var array<string, true> $linkKeys */
        $linkKeys = [];
        $tagLinks = [];

        $existingLinks = $this->pdo->query(
            'SELECT l.hadith_id, l.tag_id, l.is_primary, l.created_at
             FROM hadith_tag_links l
             INNER JOIN hadith_tags t ON t.id = l.tag_id
             WHERE t.type IN (\'collection\', \'book\')'
        )->fetchAll(PDO::FETCH_ASSOC);

        foreach ($existingLinks as $link) {
            $this->appendTagLinkRow($tagLinks, $linkKeys, $link);
        }

        $matched = 0;
        $unmatched = 0;

        $hadithStmt = $this->pdo->query('SELECT id, narrator, narrator_id FROM hadiths ORDER BY id ASC');
        while ($row = $hadithStmt->fetch(PDO::FETCH_ASSOC)) {
            $hadithId = (int) $row['id'];
            $name = trim((string) ($row['narrator'] ?? ''));
            $narratorId = isset($row['narrator_id']) ? (int) $row['narrator_id'] : null;

            if ($name === '' && ($narratorId === null || ! isset($narratorsById[$narratorId]))) {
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
            $this->pdo->prepare("DELETE FROM hadith_tag_links WHERE tag_id IN ($placeholders)")->execute($narratorTagIds);
        }

        $insert = $this->pdo->prepare(
            'INSERT IGNORE INTO hadith_tag_links (hadith_id, tag_id, is_primary, created_at) VALUES (?, ?, ?, ?)'
        );
        foreach ($tagLinks as $link) {
            if (! in_array((int) $link['tag_id'], $narratorTagIds, true)) {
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
        foreach ($this->pdo->query('SELECT hadith_id, tag_id FROM hadith_tag_links')->fetchAll(PDO::FETCH_ASSOC) as $link) {
            $counts[(int) $link['tag_id']][(int) $link['hadith_id']] = true;
        }

        $updateTag = $this->pdo->prepare('UPDATE hadith_tags SET hadith_count = ? WHERE id = ?');
        foreach ($tags as $tag) {
            $tagId = (int) $tag['id'];
            $count = isset($counts[$tagId]) ? count($counts[$tagId]) : 0;
            $updateTag->execute([$count, $tagId]);
        }

        $emptyCollections = $this->pdo->query(
            "SELECT id, name FROM hadith_tags WHERE type = 'collection' AND hadith_count = 0"
        )->fetchAll(PDO::FETCH_ASSOC);
        if ($emptyCollections !== []) {
            $ids = array_column($emptyCollections, 'id');
            $ph = implode(',', array_fill(0, count($ids), '?'));
            $this->pdo->prepare("DELETE FROM hadith_tags WHERE id IN ($ph)")->execute($ids);
        }

        if (is_dir($this->exportDir)) {
            $allLinks = $this->pdo->query('SELECT hadith_id, tag_id, is_primary, created_at FROM hadith_tag_links')->fetchAll(PDO::FETCH_ASSOC);
            $allTags = $this->pdo->query('SELECT * FROM hadith_tags')->fetchAll(PDO::FETCH_ASSOC);
            file_put_contents(
                "{$this->exportDir}/hadith_tag_links.json",
                json_encode($allLinks, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT)
            );
            file_put_contents(
                "{$this->exportDir}/hadith_tags.json",
                json_encode($allTags, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT)
            );
        }

        return [
            'matched' => $matched,
            'unmatched' => $unmatched,
            'total_links' => count($tagLinks),
            'removed_empty_collections' => count($emptyCollections),
        ];
    }

    /**
     * @param list<array<string, mixed>> $tagLinks
     * @param array<string, true> $linkKeys
     * @param array<string, mixed> $link
     */
    private function appendTagLinkRow(array &$tagLinks, array &$linkKeys, array $link): void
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
}
