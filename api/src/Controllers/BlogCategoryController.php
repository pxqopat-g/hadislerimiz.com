<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Database;
use App\Response;

final class BlogCategoryController
{
    public static function indexPublic(): void
    {
        $stmt = Database::connection()->query(
            'SELECT id, name, slug FROM blog_categories ORDER BY name ASC'
        );
        Response::json(['categories' => $stmt->fetchAll()]);
    }

    public static function indexAdmin(): void
    {
        $stmt = Database::connection()->query(
            'SELECT id, name, slug, created_at, updated_at FROM blog_categories ORDER BY name ASC'
        );
        Response::json(['categories' => $stmt->fetchAll()]);
    }

    public static function create(): void
    {
        $body = self::body();
        $name = trim((string) ($body['name'] ?? ''));
        if ($name === '') {
            Response::error('Kategori adı zorunludur');
        }

        $slug = self::resolveSlug($body, $name);
        $stmt = Database::connection()->prepare(
            'INSERT INTO blog_categories (name, slug) VALUES (?, ?)'
        );
        $stmt->execute([$name, $slug]);

        Response::json(['id' => (int) Database::connection()->lastInsertId()], 201);
    }

    public static function update(array $params): void
    {
        $id = (int) $params['id'];
        $body = self::body();
        $pdo = Database::connection();

        $existing = $pdo->prepare('SELECT * FROM blog_categories WHERE id = ?');
        $existing->execute([$id]);
        $row = $existing->fetch();
        if (!$row) {
            Response::error('Kategori bulunamadı', 404);
        }

        $fields = [];
        $values = [];

        if (array_key_exists('name', $body)) {
            $name = trim((string) $body['name']);
            if ($name === '') {
                Response::error('Kategori adı boş olamaz');
            }
            $fields[] = 'name = ?';
            $values[] = $name;
        }

        if (array_key_exists('slug', $body) || array_key_exists('name', $body)) {
            $nameForSlug = array_key_exists('name', $body)
                ? trim((string) $body['name'])
                : (string) $row['name'];
            $fields[] = 'slug = ?';
            $values[] = self::resolveSlug($body, $nameForSlug, $id);
        }

        if ($fields === []) {
            Response::error('Güncellenecek alan yok');
        }

        $values[] = $id;
        $pdo->prepare('UPDATE blog_categories SET ' . implode(', ', $fields) . ' WHERE id = ?')->execute($values);

        Response::json(['ok' => true]);
    }

    public static function delete(array $params): void
    {
        $id = (int) $params['id'];
        $pdo = Database::connection();

        $existing = $pdo->prepare('SELECT id FROM blog_categories WHERE id = ?');
        $existing->execute([$id]);
        if (!$existing->fetch()) {
            Response::error('Kategori bulunamadı', 404);
        }

        $pdo->prepare('UPDATE blog_posts SET category_id = NULL WHERE category_id = ?')->execute([$id]);
        $pdo->prepare('DELETE FROM blog_categories WHERE id = ?')->execute([$id]);

        Response::json(['ok' => true]);
    }

    /** @param array<string, mixed> $body */
    private static function resolveSlug(array $body, string $name, ?int $excludeId = null): string
    {
        $slug = trim((string) ($body['slug'] ?? ''));
        if ($slug === '') {
            $slug = self::slugify($name);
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
            $stmt = $pdo->prepare('SELECT id FROM blog_categories WHERE slug = ? LIMIT 1');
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
