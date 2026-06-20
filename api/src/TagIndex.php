<?php

declare(strict_types=1);

namespace App;

/**
 * hadith_tags üzerinde koleksiyon/kitap eşlemesi.
 */
final class TagIndex
{
    /** @var array<string, array{id: int, name: string, slug: string}> */
    private array $collectionsByKey = [];

    /** @var array<string, array{id: int, name: string, slug: string, parent_id: int}> */
    private array $booksByKey = [];

    /** @var array<int, array{id: int, name: string, slug: string, type: string, parent_id: int|null}> */
    private array $tagsById = [];

    /**
     * @param list<array<string, mixed>> $tags
     */
    public function __construct(array $tags)
    {
        foreach ($tags as $tag) {
            $id = (int) $tag['id'];
            $this->tagsById[$id] = [
                'id' => $id,
                'name' => (string) $tag['name'],
                'slug' => (string) $tag['slug'],
                'type' => (string) $tag['type'],
                'parent_id' => isset($tag['parent_id']) ? (int) $tag['parent_id'] : null,
            ];

            if ($tag['type'] === 'collection') {
                $this->collectionsByKey[$this->normalizeKey((string) $tag['name'])] = $this->tagsById[$id];
            }
        }

        foreach ($tags as $tag) {
            if ($tag['type'] !== 'book' || !isset($tag['parent_id'])) {
                continue;
            }
            $parentId = (int) $tag['parent_id'];
            $bookKey = $parentId . ':' . $this->normalizeKey((string) $tag['name']);
            $this->booksByKey[$bookKey] = [
                'id' => (int) $tag['id'],
                'name' => (string) $tag['name'],
                'slug' => (string) $tag['slug'],
                'parent_id' => $parentId,
            ];
        }
    }

    public function resolveCollectionId(string $collectionName): ?int
    {
        $key = $this->normalizeKey($collectionName);
        if (isset($this->collectionsByKey[$key])) {
            return $this->collectionsByKey[$key]['id'];
        }

        foreach ($this->collectionsByKey as $norm => $tag) {
            if (str_starts_with($norm, $key) || str_starts_with($key, $norm)) {
                return $tag['id'];
            }
        }

        $aliases = [
            'ibn mace' => 'ibn mace',
            'ibnu mace' => 'ibn mace',
            'ibnu mace' => 'ibn mace',
            'muslim' => 'muslim',
        ];
        $aliasKey = $aliases[$key] ?? null;
        if ($aliasKey !== null && isset($this->collectionsByKey[$aliasKey])) {
            return $this->collectionsByKey[$aliasKey]['id'];
        }

        return null;
    }

    public function resolveBookId(int $collectionId, ?string $bookName): ?int
    {
        if ($bookName === null || trim($bookName) === '') {
            return null;
        }

        $key = $collectionId . ':' . $this->normalizeKey($bookName);
        if (isset($this->booksByKey[$key])) {
            return $this->booksByKey[$key]['id'];
        }

        $normalizedTarget = $this->normalizeKey($bookName);
        foreach ($this->booksByKey as $bookKey => $book) {
            if ($book['parent_id'] !== $collectionId) {
                continue;
            }
            $normalizedBook = $this->normalizeKey($book['name']);
            if ($normalizedBook === $normalizedTarget
                || str_starts_with($normalizedBook, $normalizedTarget)
                || str_starts_with($normalizedTarget, $normalizedBook)) {
                return $book['id'];
            }
        }

        return null;
    }

    public function getTag(int $id): ?array
    {
        return $this->tagsById[$id] ?? null;
    }

    public function normalizeKey(string $value): string
    {
        $value = mb_strtolower(trim($value), 'UTF-8');
        $map = [
            'ı' => 'i', 'İ' => 'i', 'i̇' => 'i',
            'ş' => 's', 'Ş' => 's',
            'ğ' => 'g', 'Ğ' => 'g',
            'ü' => 'u', 'Ü' => 'u',
            'ö' => 'o', 'Ö' => 'o',
            'ç' => 'c', 'Ç' => 'c',
            'â' => 'a', 'î' => 'i', 'û' => 'u',
            "'" => '', '’' => '', '.' => '', '-' => ' ',
        ];
        $value = strtr($value, $map);
        $value = preg_replace('/\s+/u', ' ', $value) ?? $value;

        return trim($value);
    }
}
