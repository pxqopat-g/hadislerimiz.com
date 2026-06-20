<?php

declare(strict_types=1);

namespace App\Controllers;

use App\CitationHelper;
use App\Database;
use App\HadithEnricher;
use App\HadithHelper;
use App\Response;
use App\SurahSlug;
use PDO;

final class HeroHadithController
{
    public static function random(): void
    {
        $pdo = Database::connection();

        if (! self::tableExists($pdo)) {
            Response::error('Hero hadisleri henüz yapılandırılmamış', 503);
        }

        $hasContentType = self::columnExists($pdo, 'hero_hadiths', 'content_type');

        $sql = $hasContentType
            ? 'SELECT hh.*,
                      h.content AS hadith_content, h.narrator, h.source, h.source_raw,
                      hn.honorific AS narrator_honorific,
                      v.number AS verse_number, v.arabic AS verse_arabic, v.surah_id,
                      s.name AS surah_name,
                      vt.text AS verse_translation
               FROM hero_hadiths hh
               LEFT JOIN hadiths h ON h.id = hh.hadith_id
               LEFT JOIN hadith_narrators hn ON h.narrator_id = hn.id
               LEFT JOIN verses v ON v.id = hh.verse_id
               LEFT JOIN surahs s ON s.id = v.surah_id
               LEFT JOIN verse_translations vt ON vt.verse_id = v.id
                 AND vt.translation_id = (
                   SELECT id FROM quran_translations
                   WHERE is_default = 1
                   ORDER BY sort_order, id
                   LIMIT 1
                 )
               WHERE hh.is_active = 1
               ORDER BY RAND() LIMIT 1'
            : 'SELECT hh.*,
                      h.content AS hadith_content, h.narrator, h.source, h.source_raw,
                      hn.honorific AS narrator_honorific,
                      NULL AS verse_number, NULL AS verse_arabic, NULL AS surah_id, NULL AS surah_name
               FROM hero_hadiths hh
               INNER JOIN hadiths h ON h.id = hh.hadith_id
               LEFT JOIN hadith_narrators hn ON h.narrator_id = hn.id
               WHERE hh.is_active = 1
               ORDER BY RAND() LIMIT 1';

        $row = $pdo->query($sql)->fetch();

        if (! $row) {
            Response::error('Aktif hero içeriği bulunamadı', 404);
        }

        $contentType = $hasContentType ? ($row['content_type'] ?? 'hadith') : 'hadith';

        if ($contentType === 'verse' && ! empty($row['verse_id'])) {
            $arabicText = (string) ($row['verse_arabic'] ?? '');
            $customText = trim((string) ($row['display_text'] ?? ''));
            $translationText = $customText !== ''
                ? $customText
                : trim((string) ($row['verse_translation'] ?? ''));

            Response::json([
                'item' => [
                    'content_type' => 'verse',
                    'display_text' => $arabicText,
                    'arabic_text' => $arabicText,
                    'translation_text' => $translationText !== '' ? $translationText : null,
                    'href' => '/kuran/' . (SurahSlug::forId((int) $row['surah_id']) ?? 'fatiha') . '/' . (int) $row['verse_number'],
                    'surah_id' => (int) $row['surah_id'],
                    'surah_slug' => SurahSlug::forId((int) $row['surah_id']),
                    'surah_name' => $row['surah_name'],
                    'verse_number' => (int) $row['verse_number'],
                    'verse_id' => (int) $row['verse_id'],
                    'label' => 'Ayet-i Kerim',
                ],
            ]);

            return;
        }

        $hadithId = (int) ($row['hadith_id'] ?? 0);
        if ($hadithId <= 0) {
            Response::error('Hero hadis kaydı geçersiz', 500);
        }

        $displayText = ($hasContentType && ! empty($row['display_text']))
            ? $row['display_text']
            : ($row['hadith_content'] ?? '');

        $hadithRow = [
            'id' => $hadithId,
            'content' => $row['hadith_content'],
            'narrator' => $row['narrator'],
            'source' => $row['source_raw'] ?? $row['source'],
            'source_raw' => $row['source_raw'] ?? $row['source'],
            'narrator_honorific' => $row['narrator_honorific'] ?? null,
        ];
        $hadith = HadithHelper::mapRow($hadithRow);
        $hadith['narrator_slug'] = HadithEnricher::narratorSlugForHadith($pdo, $hadithId);
        $hadith['citations'] = CitationHelper::forHadith($pdo, $hadithId);

        Response::json([
            'item' => [
                'content_type' => 'hadith',
                'display_text' => $displayText,
                'href' => '/hadisler/' . $hadithId,
                'label' => 'Hadis-i Şerif',
                'hadith' => $hadith,
            ],
        ]);
    }

    public static function listAdmin(): void
    {
        $pdo = Database::connection();

        if (! self::tableExists($pdo)) {
            Response::json(['items' => []]);
        }

        $hasContentType = self::columnExists($pdo, 'hero_hadiths', 'content_type');

        $sql = $hasContentType
            ? 'SELECT hh.*,
                      h.content AS hadith_content, h.narrator, h.source, h.source_raw,
                      v.number AS verse_number, s.name AS surah_name
               FROM hero_hadiths hh
               LEFT JOIN hadiths h ON h.id = hh.hadith_id
               LEFT JOIN verses v ON v.id = hh.verse_id
               LEFT JOIN surahs s ON s.id = v.surah_id
               ORDER BY hh.sort_order ASC, hh.id ASC'
            : 'SELECT hh.*,
                      h.content, h.narrator, h.source, h.source_raw,
                      NULL AS verse_number, NULL AS surah_name,
                      \'hadith\' AS content_type, NULL AS display_text, NULL AS verse_id
               FROM hero_hadiths hh
               INNER JOIN hadiths h ON h.id = hh.hadith_id
               ORDER BY hh.sort_order ASC, hh.id ASC';

        $items = array_map(static function (array $row) use ($hasContentType): array {
            $contentType = $hasContentType ? ($row['content_type'] ?? 'hadith') : 'hadith';
            $preview = $contentType === 'verse'
                ? ($row['display_text'] ?? $row['surah_name'] . ' ' . ($row['verse_number'] ?? '') . '. Ayet')
                : ($row['display_text'] ?? $row['hadith_content'] ?? $row['content'] ?? '');

            return [
                'id' => (int) $row['id'],
                'content_type' => $contentType,
                'hadith_id' => isset($row['hadith_id']) ? (int) $row['hadith_id'] : null,
                'verse_id' => isset($row['verse_id']) ? (int) $row['verse_id'] : null,
                'display_text' => $row['display_text'] ?? null,
                'sort_order' => (int) $row['sort_order'],
                'is_active' => (bool) $row['is_active'],
                'created_at' => $row['created_at'],
                'content_preview' => mb_substr((string) $preview, 0, 120) . (mb_strlen((string) $preview) > 120 ? '…' : ''),
                'narrator' => $row['narrator'] ?? null,
                'source' => $row['source_raw'] ?? $row['source'] ?? null,
                'surah_name' => $row['surah_name'] ?? null,
                'verse_number' => isset($row['verse_number']) ? (int) $row['verse_number'] : null,
            ];
        }, $pdo->query($sql)->fetchAll());

        Response::json(['items' => $items]);
    }

    public static function create(): void
    {
        $body = json_decode(file_get_contents('php://input') ?: '', true) ?? [];
        $contentType = ($body['content_type'] ?? 'hadith') === 'verse' ? 'verse' : 'hadith';
        $displayText = trim((string) ($body['display_text'] ?? ''));
        $hadithId = isset($body['hadith_id']) ? (int) $body['hadith_id'] : null;
        $verseId = isset($body['verse_id']) ? (int) $body['verse_id'] : null;

        $pdo = Database::connection();

        if (! self::tableExists($pdo)) {
            Response::error('hero_hadiths tablosu bulunamadı. Migration 016 çalıştırılmalı.', 503);
        }

        $hasContentType = self::columnExists($pdo, 'hero_hadiths', 'content_type');

        if ($contentType === 'verse') {
            $surahId = isset($body['surah_id']) ? (int) $body['surah_id'] : null;
            $verseNumber = isset($body['verse_number']) ? (int) $body['verse_number'] : null;

            if ($surahId && $verseNumber) {
                $exists = $pdo->prepare('SELECT id FROM verses WHERE surah_id = ? AND number = ? LIMIT 1');
                $exists->execute([$surahId, $verseNumber]);
                $row = $exists->fetch();
                if (! $row) {
                    Response::error('Ayet bulunamadı', 404);
                }
                $verseId = (int) $row['id'];
            } elseif (! $verseId || $verseId <= 0) {
                Response::error('sure ve ayet numarası veya verse_id zorunludur');
            } else {
                $exists = $pdo->prepare('SELECT id FROM verses WHERE id = ? LIMIT 1');
                $exists->execute([$verseId]);
                if (! $exists->fetch()) {
                    Response::error('Ayet bulunamadı', 404);
                }
            }
            $hadithId = null;
        } else {
            if (! $hadithId || $hadithId <= 0) {
                Response::error('hadith_id zorunludur');
            }
            $exists = $pdo->prepare('SELECT id FROM hadiths WHERE id = ? LIMIT 1');
            $exists->execute([$hadithId]);
            if (! $exists->fetch()) {
                Response::error('Hadis bulunamadı', 404);
            }
            $verseId = null;
        }

        $maxOrder = (int) $pdo->query('SELECT COALESCE(MAX(sort_order), 0) FROM hero_hadiths')->fetchColumn();

        try {
            if ($hasContentType) {
                $stmt = $pdo->prepare(
                    'INSERT INTO hero_hadiths (content_type, display_text, hadith_id, verse_id, sort_order, is_active)
                     VALUES (?, ?, ?, ?, ?, 1)'
                );
                $stmt->execute([
                    $contentType,
                    $displayText !== '' ? $displayText : null,
                    $hadithId,
                    $verseId,
                    $maxOrder + 1,
                ]);
            } else {
                if ($contentType === 'verse') {
                    Response::error('Ayet desteği için migration 017 çalıştırılmalı.', 503);
                }
                $stmt = $pdo->prepare(
                    'INSERT INTO hero_hadiths (hadith_id, sort_order, is_active) VALUES (?, ?, 1)'
                );
                $stmt->execute([$hadithId, $maxOrder + 1]);
            }
        } catch (\PDOException $e) {
            $code = (int) ($e->errorInfo[1] ?? 0);
            if ($code === 1062) {
                Response::error('Bu kayıt zaten hero listesinde');
            }
            if ($contentType === 'verse' && ($code === 1048 || str_contains($e->getMessage(), 'cannot be null'))) {
                Response::error('Ayet desteği için migration 017 çalıştırılmalı.', 503);
            }
            if ($contentType === 'verse' && $code === 1054) {
                Response::error('Ayet desteği için migration 017 çalıştırılmalı.', 503);
            }
            throw $e;
        }

        Response::json(['id' => (int) $pdo->lastInsertId()], 201);
    }

    public static function update(array $params): void
    {
        $id = (int) $params['id'];
        $body = json_decode(file_get_contents('php://input') ?: '', true) ?? [];
        $fields = [];
        $values = [];

        if (array_key_exists('sort_order', $body)) {
            $fields[] = 'sort_order = ?';
            $values[] = (int) $body['sort_order'];
        }
        if (array_key_exists('is_active', $body)) {
            $fields[] = 'is_active = ?';
            $values[] = filter_var($body['is_active'], FILTER_VALIDATE_BOOLEAN) ? 1 : 0;
        }
        if (array_key_exists('display_text', $body)) {
            $fields[] = 'display_text = ?';
            $text = trim((string) $body['display_text']);
            $values[] = $text !== '' ? $text : null;
        }

        if ($fields === []) {
            Response::error('Güncellenecek alan yok');
        }

        $values[] = $id;
        Database::connection()
            ->prepare('UPDATE hero_hadiths SET ' . implode(', ', $fields) . ' WHERE id = ?')
            ->execute($values);

        Response::json(['message' => 'Güncellendi']);
    }

    public static function delete(array $params): void
    {
        Database::connection()
            ->prepare('DELETE FROM hero_hadiths WHERE id = ?')
            ->execute([(int) $params['id']]);

        Response::json(['message' => 'Hero kaydı kaldırıldı']);
    }

    private static function tableExists(PDO $pdo): bool
    {
        return (bool) $pdo->query("SHOW TABLES LIKE 'hero_hadiths'")->fetch();
    }

    private static function columnExists(PDO $pdo, string $table, string $column): bool
    {
        $stmt = $pdo->prepare(
            'SELECT COUNT(*) FROM information_schema.COLUMNS
             WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?'
        );
        $stmt->execute([$table, $column]);

        return (int) $stmt->fetchColumn() > 0;
    }
}
