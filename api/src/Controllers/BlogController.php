<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Database;
use App\Response;

final class BlogController
{
    private const SELECT_FIELDS = '
        p.id, p.slug, p.title, p.excerpt, p.content, p.cover_image, p.published_at,
        p.created_at, p.updated_at, p.author_id, p.category_id, p.view_count,
        u.display_name AS author_display_name, u.first_name AS author_first_name,
        bc.name AS category_name, bc.slug AS category_slug
    ';

    public static function index(): void
    {
        $page = max(1, (int) ($_GET['page'] ?? 1));
        $perPage = min(50, max(1, (int) ($_GET['per_page'] ?? 12)));
        $offset = ($page - 1) * $perPage;
        $categorySlug = trim((string) ($_GET['category'] ?? ''));

        $pdo = Database::connection();
        $where = "p.status = 'published'";
        $params = [];

        if ($categorySlug !== '') {
            $where .= ' AND bc.slug = ?';
            $params[] = $categorySlug;
        }

        $countSql = "SELECT COUNT(*)
                     FROM blog_posts p
                     LEFT JOIN blog_categories bc ON p.category_id = bc.id
                     WHERE $where";
        $countStmt = $pdo->prepare($countSql);
        $countStmt->execute($params);
        $total = (int) $countStmt->fetchColumn();

        $sql = "SELECT " . self::SELECT_FIELDS . "
                FROM blog_posts p
                LEFT JOIN users u ON p.author_id = u.id
                LEFT JOIN blog_categories bc ON p.category_id = bc.id
                WHERE $where
                ORDER BY p.published_at DESC, p.id DESC
                LIMIT ? OFFSET ?";
        $stmt = $pdo->prepare($sql);
        foreach ($params as $i => $param) {
            $stmt->bindValue($i + 1, $param);
        }
        $stmt->bindValue(count($params) + 1, $perPage, \PDO::PARAM_INT);
        $stmt->bindValue(count($params) + 2, $offset, \PDO::PARAM_INT);
        $stmt->execute();

        $posts = array_map([self::class, 'normalizeListRow'], $stmt->fetchAll());

        Response::json([
            'posts' => $posts,
            'pagination' => [
                'page' => $page,
                'per_page' => $perPage,
                'total' => $total,
                'total_pages' => (int) ceil($total / max(1, $perPage)),
            ],
        ]);
    }

    public static function show(array $params): void
    {
        $slug = trim((string) ($params['slug'] ?? ''));
        if ($slug === '') {
            Response::error('Slug gerekli', 400);
        }

        $stmt = Database::connection()->prepare(
            "SELECT " . self::SELECT_FIELDS . "
             FROM blog_posts p
             LEFT JOIN users u ON p.author_id = u.id
             LEFT JOIN blog_categories bc ON p.category_id = bc.id
             WHERE p.slug = ? AND p.status = 'published'
             LIMIT 1"
        );
        $stmt->execute([$slug]);
        $row = $stmt->fetch();

        if (!$row) {
            Response::error('Yazı bulunamadı', 404);
        }

        Response::json(['post' => self::normalizeDetailRow($row)]);
    }

    public static function recordView(array $params): void
    {
        $slug = trim((string) ($params['slug'] ?? ''));
        if ($slug === '') {
            Response::error('Slug gerekli', 400);
        }

        $pdo = Database::connection();
        $stmt = $pdo->prepare(
            "UPDATE blog_posts SET view_count = view_count + 1
             WHERE slug = ? AND status = 'published'"
        );
        $stmt->execute([$slug]);

        if ($stmt->rowCount() === 0) {
            Response::error('Yazı bulunamadı', 404);
        }

        $countStmt = $pdo->prepare(
            "SELECT view_count FROM blog_posts WHERE slug = ? AND status = 'published' LIMIT 1"
        );
        $countStmt->execute([$slug]);
        $count = (int) ($countStmt->fetchColumn() ?: 0);

        Response::json(['view_count' => $count]);
    }

    /** @param array<string, mixed> $row */
    private static function normalizeListRow(array $row): array
    {
        return [
            'id' => (int) $row['id'],
            'slug' => (string) $row['slug'],
            'title' => (string) $row['title'],
            'excerpt' => $row['excerpt'] !== null ? (string) $row['excerpt'] : null,
            'cover_image' => $row['cover_image'] !== null ? (string) $row['cover_image'] : null,
            'published_at' => $row['published_at'],
            'created_at' => (string) $row['created_at'],
            'updated_at' => (string) $row['updated_at'],
            'author_name' => self::authorName($row),
            'category_id' => $row['category_id'] !== null ? (int) $row['category_id'] : null,
            'category_name' => $row['category_name'] !== null ? (string) $row['category_name'] : null,
            'category_slug' => $row['category_slug'] !== null ? (string) $row['category_slug'] : null,
            'view_count' => (int) ($row['view_count'] ?? 0),
        ];
    }

    /** @param array<string, mixed> $row */
    private static function normalizeDetailRow(array $row): array
    {
        return [
            ...self::normalizeListRow($row),
            'content' => (string) $row['content'],
        ];
    }

    /** @param array<string, mixed> $row */
    private static function authorName(array $row): ?string
    {
        $display = trim((string) ($row['author_display_name'] ?? ''));
        if ($display !== '') {
            return $display;
        }
        $first = trim((string) ($row['author_first_name'] ?? ''));

        return $first !== '' ? $first : null;
    }
}
