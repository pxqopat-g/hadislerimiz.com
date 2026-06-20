<?php

declare(strict_types=1);

namespace App\Controllers;

use App\BlogCoverStorage;
use App\Database;
use App\ImageWebpConverter;
use App\Response;

final class BlogAdminController
{
    public static function index(): void
    {
        $stmt = Database::connection()->query(
            'SELECT p.id, p.slug, p.title, p.excerpt, p.content, p.cover_image, p.status,
                    p.published_at, p.author_id, p.category_id, p.view_count, p.created_at, p.updated_at,
                    u.display_name AS author_display_name, u.first_name AS author_first_name,
                    bc.name AS category_name, bc.slug AS category_slug
             FROM blog_posts p
             LEFT JOIN users u ON p.author_id = u.id
             LEFT JOIN blog_categories bc ON p.category_id = bc.id
             ORDER BY p.created_at DESC, p.id DESC'
        );

        Response::json(['posts' => array_map([self::class, 'normalizeRow'], $stmt->fetchAll())]);
    }

    public static function create(?array $user = null): void
    {
        $body = self::body();
        $title = trim((string) ($body['title'] ?? ''));
        $content = trim((string) ($body['content'] ?? ''));

        if ($title === '' || $content === '') {
            Response::error('Başlık ve içerik zorunludur');
        }

        $slug = self::resolveSlug($body, $title);
        $status = ($body['status'] ?? 'draft') === 'published' ? 'published' : 'draft';
        $publishedAt = $status === 'published' ? self::resolvePublishedAt($body) : null;
        $authorId = $user !== null ? (int) ($user['id'] ?? 0) : 0;
        $categoryId = self::nullableInt($body['category_id'] ?? null);

        $stmt = Database::connection()->prepare(
            'INSERT INTO blog_posts (slug, title, excerpt, content, cover_image, status, published_at, author_id, category_id)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([
            $slug,
            $title,
            self::nullableTrim($body['excerpt'] ?? null),
            $content,
            self::nullableTrim($body['cover_image'] ?? null),
            $status,
            $publishedAt,
            $authorId > 0 ? $authorId : null,
            $categoryId,
        ]);

        Response::json(['id' => (int) Database::connection()->lastInsertId()], 201);
    }

    public static function update(array $params): void
    {
        $id = (int) $params['id'];
        $body = self::body();
        $pdo = Database::connection();

        $existing = $pdo->prepare('SELECT * FROM blog_posts WHERE id = ?');
        $existing->execute([$id]);
        $row = $existing->fetch();
        if (!$row) {
            Response::error('Yazı bulunamadı', 404);
        }

        $fields = [];
        $values = [];

        if (array_key_exists('title', $body)) {
            $title = trim((string) $body['title']);
            if ($title === '') {
                Response::error('Başlık boş olamaz');
            }
            $fields[] = 'title = ?';
            $values[] = $title;
        }

        if (array_key_exists('slug', $body) || array_key_exists('title', $body)) {
            $titleForSlug = array_key_exists('title', $body)
                ? trim((string) $body['title'])
                : (string) $row['title'];
            $fields[] = 'slug = ?';
            $values[] = self::resolveSlug($body, $titleForSlug, $id);
        }

        foreach (['excerpt', 'cover_image'] as $field) {
            if (array_key_exists($field, $body)) {
                $fields[] = "$field = ?";
                $values[] = self::nullableTrim($body[$field]);
            }
        }

        if (array_key_exists('content', $body)) {
            $content = trim((string) $body['content']);
            if ($content === '') {
                Response::error('İçerik boş olamaz');
            }
            $fields[] = 'content = ?';
            $values[] = $content;
        }

        if (array_key_exists('category_id', $body)) {
            $fields[] = 'category_id = ?';
            $values[] = self::nullableInt($body['category_id']);
        }

        if (array_key_exists('status', $body)) {
            $status = $body['status'] === 'published' ? 'published' : 'draft';
            $fields[] = 'status = ?';
            $values[] = $status;

            if ($status === 'published') {
                $fields[] = 'published_at = ?';
                $values[] = self::resolvePublishedAt($body, $row['published_at'] ?? null);
            } elseif ($status === 'draft') {
                $fields[] = 'published_at = ?';
                $values[] = null;
            }
        } elseif (array_key_exists('published_at', $body) && ($row['status'] ?? '') === 'published') {
            $fields[] = 'published_at = ?';
            $values[] = self::resolvePublishedAt($body, $row['published_at'] ?? null);
        }

        if ($fields === []) {
            Response::error('Güncellenecek alan yok');
        }

        $values[] = $id;
        $pdo->prepare('UPDATE blog_posts SET ' . implode(', ', $fields) . ' WHERE id = ?')->execute($values);

        Response::json(['ok' => true]);
    }

    public static function uploadCover(): void
    {
        if (empty($_FILES['cover']) || $_FILES['cover']['error'] !== UPLOAD_ERR_OK) {
            Response::error('Dosya yüklenemedi');
        }

        $slug = self::slugify(trim((string) ($_POST['slug'] ?? '')));
        if ($slug === '') {
            Response::error('Kapak yüklemek için önce slug girin veya başlık yazın');
        }

        try {
            $uploadDir = BlogCoverStorage::resolveUploadDir();
            $filename = $slug . '.webp';
            $dest = $uploadDir . DIRECTORY_SEPARATOR . $filename;
            ImageWebpConverter::saveUploadAsWebp($_FILES['cover'], $dest);

            Response::json([
                'url' => BlogCoverStorage::publicPathForFilename($filename),
            ]);
        } catch (\InvalidArgumentException $e) {
            Response::error($e->getMessage(), 400);
        } catch (\Throwable $e) {
            Response::error('Kapak görseli işlenemedi', 500);
        }
    }

    public static function delete(array $params): void
    {
        $id = (int) $params['id'];
        $pdo = Database::connection();

        $existing = $pdo->prepare('SELECT id FROM blog_posts WHERE id = ?');
        $existing->execute([$id]);
        if (!$existing->fetch()) {
            Response::error('Yazı bulunamadı', 404);
        }

        $pdo->prepare('DELETE FROM blog_posts WHERE id = ?')->execute([$id]);
        Response::json(['ok' => true]);
    }

    /** @param array<string, mixed> $row */
    private static function normalizeRow(array $row): array
    {
        $authorDisplay = trim((string) ($row['author_display_name'] ?? ''));
        $authorFirst = trim((string) ($row['author_first_name'] ?? ''));

        return [
            'id' => (int) $row['id'],
            'slug' => (string) $row['slug'],
            'title' => (string) $row['title'],
            'excerpt' => $row['excerpt'] !== null ? (string) $row['excerpt'] : null,
            'content' => (string) ($row['content'] ?? ''),
            'cover_image' => $row['cover_image'] !== null ? (string) $row['cover_image'] : null,
            'status' => (string) $row['status'],
            'published_at' => $row['published_at'],
            'author_id' => $row['author_id'] !== null ? (int) $row['author_id'] : null,
            'author_name' => $authorDisplay !== '' ? $authorDisplay : ($authorFirst !== '' ? $authorFirst : null),
            'category_id' => $row['category_id'] !== null ? (int) $row['category_id'] : null,
            'category_name' => $row['category_name'] !== null ? (string) $row['category_name'] : null,
            'category_slug' => $row['category_slug'] !== null ? (string) $row['category_slug'] : null,
            'view_count' => (int) ($row['view_count'] ?? 0),
            'created_at' => (string) $row['created_at'],
            'updated_at' => (string) $row['updated_at'],
        ];
    }

    /** @param array<string, mixed> $body */
    private static function resolveSlug(array $body, string $title, ?int $excludeId = null): string
    {
        $slug = trim((string) ($body['slug'] ?? ''));
        if ($slug === '') {
            $slug = self::slugify($title);
        } else {
            $slug = self::slugify($slug);
        }

        if ($slug === '') {
            Response::error('Geçerli bir slug üretilemedi');
        }

        $pdo = Database::connection();
        $candidate = $slug;
        $i = 2;
        while (true) {
            $stmt = $pdo->prepare('SELECT id FROM blog_posts WHERE slug = ? LIMIT 1');
            $stmt->execute([$candidate]);
            $found = $stmt->fetch();
            if (!$found || ($excludeId !== null && (int) $found['id'] === $excludeId)) {
                return $candidate;
            }
            $candidate = $slug . '-' . $i;
            $i++;
        }
    }

    private static function slugify(string $value): string
    {
        $map = [
            'ş' => 's', 'Ş' => 's', 'ı' => 'i', 'İ' => 'i', 'ğ' => 'g', 'Ğ' => 'g',
            'ü' => 'u', 'Ü' => 'u', 'ö' => 'o', 'Ö' => 'o', 'ç' => 'c', 'Ç' => 'c',
        ];
        $value = strtr($value, $map);
        $value = mb_strtolower($value, 'UTF-8');
        $value = preg_replace('/[^a-z0-9]+/u', '-', $value) ?? '';
        $value = trim($value, '-');

        return $value;
    }

    /** @param array<string, mixed> $body */
    private static function resolvePublishedAt(array $body, ?string $existing = null): string
    {
        $raw = trim((string) ($body['published_at'] ?? ''));
        if ($raw !== '') {
            return date('Y-m-d H:i:s', strtotime($raw) ?: time());
        }
        if ($existing !== null && trim($existing) !== '') {
            return $existing;
        }

        return date('Y-m-d H:i:s');
    }

    private static function nullableTrim(mixed $value): ?string
    {
        if ($value === null) {
            return null;
        }
        $trimmed = trim((string) $value);

        return $trimmed === '' ? null : $trimmed;
    }

    private static function nullableInt(mixed $value): ?int
    {
        if ($value === null || $value === '') {
            return null;
        }
        $int = (int) $value;

        return $int > 0 ? $int : null;
    }

    /** @return array<string, mixed> */
    private static function body(): array
    {
        $raw = file_get_contents('php://input');
        if ($raw === false || $raw === '') {
            return [];
        }
        $decoded = json_decode($raw, true);

        return is_array($decoded) ? $decoded : [];
    }
}
