<?php

declare(strict_types=1);

namespace App;

/**
 * hadith_categories eşlemesi (ks ana/alt kategori → category_id).
 */
final class CategoryIndex
{
    /** @var array<string, array{id: int, name: string, parent_id: int|null}> */
    private array $byKey = [];

    /** @var array<int, array{id: int, name: string, parent_id: int|null}> */
    private array $byId = [];

    /**
     * @param list<array<string, mixed>> $categories
     */
    public function __construct(array $categories, private readonly TagIndex $tagIndex)
    {
        foreach ($categories as $cat) {
            $id = (int) $cat['id'];
            $row = [
                'id' => $id,
                'name' => (string) $cat['name'],
                'parent_id' => isset($cat['parent_id']) ? (int) $cat['parent_id'] : null,
            ];
            $this->byId[$id] = $row;
            $this->byKey[$this->tagIndex->normalizeKey($row['name'])] = $row;
        }
    }

    public function resolveSubCategoryId(string $mainCategory, string $subCategory): ?int
    {
        $subKey = $this->tagIndex->normalizeKey($subCategory);
        if (isset($this->byKey[$subKey])) {
            return $this->byKey[$subKey]['id'];
        }

        foreach ($this->byKey as $key => $cat) {
            if ($cat['parent_id'] === null) {
                continue;
            }
            if ($key === $subKey || str_contains($key, $subKey) || str_contains($subKey, $key)) {
                return $cat['id'];
            }
        }

        $mainKey = $this->tagIndex->normalizeKey($mainCategory);
        foreach ($this->byKey as $key => $cat) {
            if ($cat['parent_id'] === null && ($key === $mainKey || str_contains($key, $mainKey))) {
                return $cat['id'];
            }
        }

        return null;
    }

    public function getName(int $id): ?string
    {
        return $this->byId[$id]['name'] ?? null;
    }
}
