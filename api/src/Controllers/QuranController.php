<?php

declare(strict_types=1);

namespace App\Controllers;

use App\CacheService;
use App\Database;
use App\Response;
use App\SurahSlug;
use PDO;

final class QuranController
{
    public static function translations(): void
    {
        $stmt = Database::connection()->query(
            'SELECT id, slug, name, translator, language, is_default, sort_order
             FROM quran_translations ORDER BY sort_order ASC, id ASC'
        );
        Response::json(['translations' => $stmt->fetchAll()]);
    }

    public static function surahs(): void
    {
        $data = CacheService::remember('quran.surahs', CacheService::daysFromNow(7), static function (): array {
            $stmt = Database::connection()->query(
                'SELECT id, name, arabic_name, verse_count, slug FROM surahs ORDER BY id ASC'
            );
            $surahs = $stmt->fetchAll();
            foreach ($surahs as &$row) {
                if (empty($row['slug'])) {
                    $row['slug'] = SurahSlug::forId((int) $row['id']);
                }
            }
            unset($row);

            return ['surahs' => $surahs];
        });

        Response::json($data);
    }

    public static function surahBySlug(array $params): void
    {
        $slug = trim((string) ($params['surahSlug'] ?? ''));
        $pdo = Database::connection();
        $stmt = $pdo->prepare(
            'SELECT id, name, arabic_name, verse_count, slug FROM surahs WHERE slug = ? LIMIT 1'
        );
        $stmt->execute([$slug]);
        $row = $stmt->fetch();

        if (!$row) {
            $id = SurahSlug::idForSlug($slug);
            if ($id !== null) {
                $stmt = $pdo->prepare(
                    'SELECT id, name, arabic_name, verse_count, slug FROM surahs WHERE id = ? LIMIT 1'
                );
                $stmt->execute([$id]);
                $row = $stmt->fetch();
                if ($row && empty($row['slug'])) {
                    $row['slug'] = SurahSlug::forId($id);
                }
            }
        }

        if (!$row) {
            Response::error('Sure bulunamadı', 404);
        }

        Response::json(['surah' => $row]);
    }

    public static function verses(array $params): void
    {
        $surahId = (int) $params['surahId'];
        $slug = $_GET['translation'] ?? null;

        $pdo = Database::connection();
        $translationId = self::resolveTranslationId($pdo, $slug);

        $stmt = $pdo->prepare(
            'SELECT v.id, v.surah_id, v.number, v.arabic, vt.text AS translation
             FROM verses v
             LEFT JOIN verse_translations vt
               ON vt.verse_id = v.id AND vt.translation_id = ?
             WHERE v.surah_id = ?
             ORDER BY v.number ASC'
        );
        $stmt->execute([$translationId, $surahId]);
        $verses = $stmt->fetchAll();

        Response::json([
            'verses' => $verses,
            'translation_id' => $translationId,
        ]);
    }

    public static function updatePreference(array $params, array $user): void
    {
        $body = json_decode(file_get_contents('php://input') ?: '', true) ?? [];
        $slug = trim((string) ($body['translation'] ?? $body['slug'] ?? ''));

        if ($slug === '') {
            Response::error('Meal seçimi gerekli');
        }

        $pdo = Database::connection();
        $translationId = self::resolveTranslationId($pdo, $slug);

        $stmt = $pdo->prepare(
            'INSERT INTO user_quran_preferences (user_id, translation_id) VALUES (?, ?)
             ON DUPLICATE KEY UPDATE translation_id = VALUES(translation_id)'
        );
        $stmt->execute([(int) $user['id'], $translationId]);

        Response::json(['message' => 'Meal tercihi kaydedildi', 'translation_id' => $translationId]);
    }

    public static function getPreference(array $params, array $user): void
    {
        $pdo = Database::connection();
        $stmt = $pdo->prepare(
            'SELECT qt.slug, qt.name, qt.id
             FROM user_quran_preferences uqp
             JOIN quran_translations qt ON qt.id = uqp.translation_id
             WHERE uqp.user_id = ? LIMIT 1'
        );
        $stmt->execute([(int) $user['id']]);
        $pref = $stmt->fetch();

        if (!$pref) {
            $default = $pdo->query(
                'SELECT id, slug, name FROM quran_translations WHERE is_default = 1 ORDER BY id LIMIT 1'
            )->fetch();
            Response::json(['preference' => $default ?: null]);
        }

        Response::json(['preference' => $pref]);
    }

    private static function resolveTranslationId(PDO $pdo, ?string $slug): int
    {
        if ($slug !== null && $slug !== '') {
            $stmt = $pdo->prepare('SELECT id FROM quran_translations WHERE slug = ? LIMIT 1');
            $stmt->execute([$slug]);
            $id = (int) $stmt->fetchColumn();
            if ($id > 0) {
                return $id;
            }
        }

        $stmt = $pdo->query(
            'SELECT id FROM quran_translations WHERE is_default = 1 ORDER BY sort_order, id LIMIT 1'
        );
        $id = (int) $stmt->fetchColumn();
        if ($id > 0) {
            return $id;
        }

        return (int) $pdo->query('SELECT id FROM quran_translations ORDER BY id LIMIT 1')->fetchColumn();
    }
}
