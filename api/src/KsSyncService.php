<?php

declare(strict_types=1);

namespace App;

/**
 * ks.txt verisini export JSON + isteğe bağlı MySQL ile senkronize eder.
 */
final class KsSyncService
{
    private TagIndex $tagIndex;
    private CategoryIndex $categoryIndex;
    private CitationBuilder $citationBuilder;

    /** @var array<int, array<string, mixed>> */
    private array $hadithsById = [];

    /** @var array<string, array{id: int, name: string, slug: string}> */
    private array $narratorsByKey = [];

    /** @var array<string, int> */
    private array $narratorTagsByKey = [];

    /** @var list<array<string, mixed>> */
    private array $tags = [];

    /** @var list<array<string, mixed>> */
    private array $categories = [];

    public function __construct(
        private readonly string $exportDir,
    ) {
    }

    /**
     * @return array<string, mixed>
     */
    public function sync(string $ksPath, bool $updateContent = false): array
    {
        $this->loadExports();

        $reader = new KsReader();
        $rows = $reader->read($ksPath);

        $citations = [];
        $tagLinks = [];
        $citationId = 1;
        $report = [
            'total_rows' => count($rows),
            'sources_updated' => 0,
            'narrators_updated' => 0,
            'categories_updated' => 0,
            'content_diffs' => [],
            'unmatched_ids' => [],
            'parse_ok' => 0,
            'parse_partial' => 0,
            'parse_manual' => 0,
            'removed_bad_book_tags' => [],
            'removed_empty_collections' => [],
            'removed_hidden_collections' => [],
            'narrator_tag_links' => 0,
            'narrator_tag_unmatched' => 0,
        ];

        $badBookTagIds = $this->findBadBookTags();
        /** @var array<string, true> $linkKeys */
        $linkKeys = [];

        foreach ($rows as $row) {
            $hadithId = $row['line'];
            if (!isset($this->hadithsById[$hadithId])) {
                $report['unmatched_ids'][] = $hadithId;
                continue;
            }

            $hadith = &$this->hadithsById[$hadithId];
            $oldSource = (string) ($hadith['source'] ?? '');

            if ($oldSource !== $row['source']) {
                $report['sources_updated']++;
            }

            $hadith['source'] = $row['source'];
            $hadith['source_raw'] = $row['source'];

            if ($updateContent && ($hadith['content'] ?? '') !== $row['content']) {
                $report['content_diffs'][] = [
                    'id' => $hadithId,
                    'old_len' => mb_strlen((string) $hadith['content']),
                    'new_len' => mb_strlen($row['content']),
                ];
                $hadith['content'] = $row['content'];
            }

            $narratorId = $this->resolveNarratorId($row['narrator']);
            if ($narratorId !== null && ($hadith['narrator_id'] ?? null) !== $narratorId) {
                $report['narrators_updated']++;
            }
            if ($narratorId !== null) {
                $hadith['narrator_id'] = $narratorId;
            }
            $hadith['narrator'] = $row['narrator'];

            $categoryId = $this->categoryIndex->resolveSubCategoryId(
                $row['main_category'],
                $row['sub_category']
            );
            if ($categoryId !== null && ($hadith['category_id'] ?? null) !== $categoryId) {
                $report['categories_updated']++;
                $hadith['category_id'] = $categoryId;
            }

            $built = $this->citationBuilder->buildFromSource($row['source'], $hadithId);
            $linkTags = [];
            $isFirst = true;

            foreach ($built as $item) {
                $item['id'] = $citationId++;
                $item['created_at'] = date('c');
                unset($item['collection_name'], $item['book_name']);
                $citations[] = $item;

                match ($item['parse_status']) {
                    'ok' => $report['parse_ok']++,
                    'partial' => $report['parse_partial']++,
                    default => $report['parse_manual']++,
                };

                if ($item['collection_tag_id'] !== null) {
                    $linkTags[(int) $item['collection_tag_id']] = $isFirst;
                    $isFirst = false;
                }
                if ($item['book_tag_id'] !== null) {
                    $linkTags[(int) $item['book_tag_id']] = false;
                }
            }

            foreach ($linkTags as $tagId => $primary) {
                $this->appendTagLink($tagLinks, $linkKeys, $hadithId, $tagId, $primary);
            }

            $narratorTagId = $this->resolveNarratorTagId($row['narrator'], $narratorId);
            if ($narratorTagId !== null) {
                $this->appendTagLink($tagLinks, $linkKeys, $hadithId, $narratorTagId, false);
                $report['narrator_tag_links']++;
            } else {
                $report['narrator_tag_unmatched']++;
            }
        }

        $this->recomputeTagCounts($tagLinks);
        $this->removeBadBookTags($badBookTagIds, $report);
        $this->removeEmptyCollections($report);
        $this->removeHiddenCollections($report);

        $this->writeJson('hadiths.json', array_values($this->hadithsById));
        $this->writeJson('hadith_citations.json', $citations);
        $this->writeJson('hadith_tag_links.json', $tagLinks);
        $this->writeJson('hadith_tags.json', $this->tags);

        $report['citations_total'] = count($citations);
        $report['tag_links_total'] = count($tagLinks);
        $report['manual_samples'] = array_values(array_filter($citations, static fn (array $c) => $c['parse_status'] === 'manual'));
        $report['manual_samples'] = array_slice($report['manual_samples'], 0, 20);
        $report['partial_count_by_hadith'] = count(array_unique(array_map(
            static fn (array $c) => $c['hadith_id'],
            array_filter($citations, static fn (array $c) => $c['parse_status'] === 'partial')
        )));
        $report['generated_at'] = date('c');

        return $report;
    }

    private function loadExports(): void
    {
        $this->hadithsById = [];
        foreach ($this->readJson('hadiths.json') as $row) {
            $this->hadithsById[(int) $row['id']] = $row;
        }

        $this->tags = $this->readJson('hadith_tags.json');
        $this->categories = $this->readJson('hadith_categories.json');
        $this->tagIndex = new TagIndex($this->tags);
        $this->categoryIndex = new CategoryIndex($this->categories, $this->tagIndex);
        $this->citationBuilder = new CitationBuilder(new SourceParser(), $this->tagIndex);

        foreach ($this->readJson('hadith_narrators.json') as $narrator) {
            $key = $this->tagIndex->normalizeKey((string) $narrator['name']);
            $this->narratorsByKey[$key] = [
                'id' => (int) $narrator['id'],
                'name' => (string) $narrator['name'],
                'slug' => (string) $narrator['slug'],
            ];
        }

        $this->narratorTagsByKey = [];
        foreach ($this->tags as $tag) {
            if (($tag['type'] ?? '') !== 'narrator') {
                continue;
            }
            $this->narratorTagsByKey[$this->tagIndex->normalizeKey((string) $tag['name'])] = (int) $tag['id'];
        }
    }

    /**
     * @return list<int>
     */
    private function findBadBookTags(): array
    {
        $bad = [];
        foreach ($this->tags as $tag) {
            if ($tag['type'] !== 'book') {
                continue;
            }
            $name = (string) $tag['name'];
            if (str_starts_with($name, '[')
                || str_contains($name, 'rivayette bulunmu')
                || str_contains($name, 'talik')) {
                $bad[] = (int) $tag['id'];
            }
        }

        return $bad;
    }

    /**
     * @param list<int> $badIds
     * @param array<string, mixed> $report
     */
    private function removeBadBookTags(array $badIds, array &$report): void
    {
        if ($badIds === []) {
            return;
        }

        $badLookup = array_fill_keys($badIds, true);
        $this->tags = array_values(array_filter(
            $this->tags,
            static function (array $tag) use ($badLookup, &$report): bool {
                if (isset($badLookup[(int) $tag['id']])) {
                    $report['removed_bad_book_tags'][] = [
                        'id' => (int) $tag['id'],
                        'name' => $tag['name'],
                    ];
                    return false;
                }
                return true;
            }
        ));
    }

    /**
     * @param list<array<string, mixed>> $tagLinks
     */
    private function recomputeTagCounts(array $tagLinks): void
    {
        /** @var array<int, array<int, true>> $counts */
        $counts = [];
        foreach ($tagLinks as $link) {
            $tagId = (int) $link['tag_id'];
            $counts[$tagId][(int) $link['hadith_id']] = true;
        }

        foreach ($this->tags as &$tag) {
            $tagId = (int) $tag['id'];
            $tag['hadith_count'] = isset($counts[$tagId]) ? count($counts[$tagId]) : 0;
        }
        unset($tag);
    }

    /**
     * @param list<array<string, mixed>> $tagLinks
     * @param array<string, true> $linkKeys
     */
    private function appendTagLink(
        array &$tagLinks,
        array &$linkKeys,
        int $hadithId,
        int $tagId,
        bool $isPrimary,
    ): void {
        $key = $hadithId . ':' . $tagId;
        if (isset($linkKeys[$key])) {
            return;
        }

        $linkKeys[$key] = true;
        $tagLinks[] = [
            'hadith_id' => $hadithId,
            'tag_id' => $tagId,
            'is_primary' => $isPrimary,
            'created_at' => date('c'),
        ];
    }

    /**
     * @param array<string, mixed> $report
     */
    private function removeEmptyCollections(array &$report): void
    {
        $this->tags = array_values(array_filter(
            $this->tags,
            static function (array $tag) use (&$report): bool {
                if (($tag['type'] ?? '') === 'collection' && (int) ($tag['hadith_count'] ?? 0) === 0) {
                    $report['removed_empty_collections'][] = [
                        'id' => (int) $tag['id'],
                        'name' => $tag['name'],
                    ];
                    return false;
                }
                return true;
            }
        ));
    }

    /**
     * @param array<string, mixed> $report
     */
    private function removeHiddenCollections(array &$report): void
    {
        $this->tags = array_values(array_filter(
            $this->tags,
            static function (array $tag) use (&$report): bool {
                if (($tag['type'] ?? '') === 'collection'
                    && TagFilters::isHiddenCollection((string) ($tag['slug'] ?? ''))) {
                    $report['removed_hidden_collections'][] = [
                        'id' => (int) $tag['id'],
                        'name' => $tag['name'],
                    ];
                    return false;
                }
                return true;
            }
        ));
    }

    private function resolveNarratorTagId(string $name, ?int $narratorId = null): ?int
    {
        $key = $this->tagIndex->normalizeKey($name);
        if ($key !== '' && isset($this->narratorTagsByKey[$key])) {
            return $this->narratorTagsByKey[$key];
        }

        if ($key !== '') {
            foreach ($this->narratorTagsByKey as $norm => $tagId) {
                if (str_starts_with($norm, $key) || str_starts_with($key, $norm)) {
                    return $tagId;
                }
            }
        }

        if ($narratorId !== null) {
            foreach ($this->narratorsByKey as $norm => $narrator) {
                if ($narrator['id'] !== $narratorId) {
                    continue;
                }
                if (isset($this->narratorTagsByKey[$norm])) {
                    return $this->narratorTagsByKey[$norm];
                }
                break;
            }
        }

        return null;
    }

    private function resolveNarratorId(string $name): ?int
    {
        $key = $this->tagIndex->normalizeKey($name);
        if (isset($this->narratorsByKey[$key])) {
            return $this->narratorsByKey[$key]['id'];
        }

        foreach ($this->narratorsByKey as $norm => $narrator) {
            if (str_starts_with($norm, $key) || str_starts_with($key, $norm)) {
                return $narrator['id'];
            }
        }

        return null;
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function readJson(string $file): array
    {
        $path = $this->exportDir . '/' . $file;
        if (!is_file($path)) {
            return [];
        }

        $data = json_decode((string) file_get_contents($path), true);

        return is_array($data) ? $data : [];
    }

    /**
     * @param list<array<string, mixed>> $rows
     */
    private function writeJson(string $file, array $rows): void
    {
        $path = $this->exportDir . '/' . $file;
        file_put_contents(
            $path,
            json_encode($rows, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT)
        );
    }
}
