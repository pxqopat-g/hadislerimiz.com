<?php

declare(strict_types=1);

namespace App;

/**
 * Kaynak listesinde gösterilmeyecek koleksiyonlar.
 * Rezin tahric/ilave referansıdır; klasik hadis kitabı değildir.
 */
final class TagFilters
{
    /** @var list<string> */
    public const HIDDEN_COLLECTION_SLUGS = ['rezin'];

    public static function isHiddenCollection(string $slug): bool
    {
        return in_array(mb_strtolower(trim($slug), 'UTF-8'), self::HIDDEN_COLLECTION_SLUGS, true);
    }

    public static function hiddenCollectionSql(string $alias = 'hadith_tags'): string
    {
        $slugs = implode("','", self::HIDDEN_COLLECTION_SLUGS);

        return " AND {$alias}.slug NOT IN ('{$slugs}')";
    }
}
