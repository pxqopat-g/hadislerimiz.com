<?php

declare(strict_types=1);

namespace App\Controllers;

use App\CacheService;
use App\Database;
use App\Response;

final class CategoryController
{
    public static function index(): void
    {
        $data = CacheService::remember('categories.index', CacheService::daysFromNow(1), static function (): array {
            $stmt = Database::connection()->query(
                'SELECT id, name, slug, description, parent_id, hadith_count, created_at
                 FROM hadith_categories ORDER BY id ASC'
            );

            return ['categories' => $stmt->fetchAll()];
        });

        Response::json($data);
    }

    public static function grouped(): void
    {
        $data = CacheService::remember('categories.grouped', CacheService::daysFromNow(1), static function (): array {
            $stmt = Database::connection()->query(
                'SELECT id, name, slug, description, parent_id, hadith_count, created_at
                 FROM hadith_categories ORDER BY parent_id IS NOT NULL, id ASC'
            );
            $all = $stmt->fetchAll();
            $roots = [];
            $children = [];

            foreach ($all as $cat) {
                if ($cat['parent_id'] === null) {
                    $roots[] = $cat;
                } else {
                    $children[(int) $cat['parent_id']][] = $cat;
                }
            }

            $grouped = array_map(static function (array $root) use ($children): array {
                return [
                    ...$root,
                    'children' => $children[(int) $root['id']] ?? [],
                ];
            }, $roots);

            return ['groups' => $grouped];
        });

        Response::json($data);
    }

    public static function showBySlug(array $params): void
    {
        $slug = trim($params['slug'] ?? '');
        if ($slug === '') {
            Response::error('Kategori bulunamadı', 404);
        }

        $stmt = Database::connection()->prepare(
            'SELECT id, name, slug, description, parent_id, hadith_count, created_at
             FROM hadith_categories WHERE slug = ? LIMIT 1'
        );
        $stmt->execute([$slug]);
        $category = $stmt->fetch();

        if (!$category) {
            Response::error('Kategori bulunamadı', 404);
        }

        Response::json(['category' => $category]);
    }
}
