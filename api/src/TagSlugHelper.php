<?php

declare(strict_types=1);

namespace App;

use PDO;

final class TagSlugHelper
{
    /**
     * @return array{narrator_slug?: string, book_slug?: string, collection_slug?: string}
     */
    public static function forHadith(PDO $pdo, int $hadithId): array
    {
        $stmt = $pdo->prepare(
            'SELECT t.type, t.slug
             FROM hadith_tag_links l
             INNER JOIN hadith_tags t ON t.id = l.tag_id
             WHERE l.hadith_id = ?'
        );
        $stmt->execute([$hadithId]);

        $result = [];
        foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $row) {
            $type = (string) $row['type'];
            $slug = (string) $row['slug'];
            if ($type === 'narrator' && ! isset($result['narrator_slug'])) {
                $result['narrator_slug'] = $slug;
            }
            if ($type === 'book' && ! isset($result['book_slug'])) {
                $result['book_slug'] = $slug;
            }
            if ($type === 'collection' && ! isset($result['collection_slug'])) {
                $result['collection_slug'] = $slug;
            }
        }

        return $result;
    }
}
