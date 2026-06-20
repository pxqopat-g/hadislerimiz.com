<?php

declare(strict_types=1);

namespace App;

use PDO;

final class HadithHelper
{
    private static ?bool $hasContentCharLengthColumn = null;
    public static function mapRow(array $row): array
    {
        return [
            'id' => (int) $row['id'],
            'content' => $row['content'],
            'narrator' => $row['narrator'],
            'source' => $row['source_raw'] ?? $row['source'],
            'source_raw' => $row['source_raw'] ?? $row['source'],
            'explanation' => $row['explanation'] ?? null,
            'created_at' => $row['created_at'] ?? null,
            'updated_at' => $row['updated_at'] ?? null,
            'category_id' => isset($row['category_id']) ? (int) $row['category_id'] : null,
            'category_name' => $row['category_name'] ?? null,
            'category_slug' => $row['category_slug'] ?? null,
            'slug' => HadithSlug::make($row['category_slug'] ?? null, (string) ($row['narrator'] ?? '')),
            'narrator_id' => isset($row['narrator_id']) ? (int) $row['narrator_id'] : null,
            'narrator_honorific' => $row['narrator_honorific'] ?? $row['honorific'] ?? null,
        ];
    }

    public static function selectWithHonorific(string $where = '1=1', array $params = []): string
    {
        return "SELECT h.*, hn.honorific AS narrator_honorific, hc.name AS category_name, hc.slug AS category_slug
                FROM hadiths h
                LEFT JOIN hadith_narrators hn ON h.narrator_id = hn.id
                LEFT JOIN hadith_categories hc ON h.category_id = hc.id
                WHERE $where";
    }

    public static function selectListWithHonorific(string $where = '1=1'): string
    {
        return "SELECT h.id, h.content, h.narrator, h.source, h.category_id, h.narrator_id, h.created_at,
                       hn.honorific AS narrator_honorific, hc.name AS category_name, hc.slug AS category_slug
                FROM hadiths h
                LEFT JOIN hadith_narrators hn ON h.narrator_id = hn.id
                LEFT JOIN hadith_categories hc ON h.category_id = hc.id
                WHERE $where";
    }

    public const LIST_PREVIEW_CHAR_THRESHOLD = 220;
    public const LIST_PREVIEW_CONTENT_MAX = 200;

    public static function mapListRow(array $row): array
    {
        $mapped = self::mapRow([
            ...$row,
            'source_raw' => $row['source'] ?? null,
        ]);
        unset($mapped['source_raw']);

        $fullContent = $mapped['content'];
        $preview = self::truncateToFirstSentence($fullContent);
        if (mb_strlen($preview) > self::LIST_PREVIEW_CONTENT_MAX) {
            $preview = self::truncateContent($preview, self::LIST_PREVIEW_CONTENT_MAX);
        }

        $mapped['content'] = $preview;
        $mapped['is_truncated'] = trim($preview) !== trim($fullContent);

        return $mapped;
    }

    public static function hasContentCharLengthColumn(PDO $pdo): bool
    {
        if (self::$hasContentCharLengthColumn !== null) {
            return self::$hasContentCharLengthColumn;
        }

        $stmt = $pdo->prepare(
            'SELECT COUNT(*) FROM information_schema.COLUMNS
             WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?'
        );
        $stmt->execute(['hadiths', 'content_char_length']);
        self::$hasContentCharLengthColumn = (int) $stmt->fetchColumn() > 0;

        return self::$hasContentCharLengthColumn;
    }

    /**
     * @return list<int>
     */
    public static function pickRandomHadithIds(PDO $pdo, int $limit, ?int $maxCharLength = null): array
    {
        if ($limit <= 0) {
            return [];
        }

        if ($maxCharLength === null) {
            $stmt = $pdo->prepare('SELECT id FROM hadiths ORDER BY RAND() LIMIT ?');
            $stmt->bindValue(1, $limit, PDO::PARAM_INT);
            $stmt->execute();

            return array_map('intval', $stmt->fetchAll(PDO::FETCH_COLUMN));
        }

        if (self::hasContentCharLengthColumn($pdo)) {
            $where = 'content_char_length <= ?';
        } else {
            $where = 'CHAR_LENGTH(content) <= ?';
        }

        $idStmt = $pdo->prepare("SELECT id FROM hadiths WHERE $where");
        $idStmt->execute([$maxCharLength]);
        $ids = array_map('intval', $idStmt->fetchAll(PDO::FETCH_COLUMN));

        if ($ids === []) {
            return [];
        }

        shuffle($ids);

        return array_slice($ids, 0, min($limit, count($ids)));
    }

    public static function truncateContent(string $content, int $max = 150): string
    {
        if (mb_strlen($content) <= $max) {
            return $content;
        }
        return mb_substr($content, 0, $max - 3) . '...';
    }

    public static function truncateToFirstSentence(string $content): string
    {
        $trimmed = trim($content);
        if ($trimmed === '') {
            return '';
        }

        $length = mb_strlen($trimmed);
        for ($i = 0; $i < $length; $i++) {
            $ch = mb_substr($trimmed, $i, 1);
            if (!in_array($ch, ['.', '!', '?'], true)) {
                continue;
            }
            if ($ch === '.' && self::isAbbreviationPeriod($trimmed, $i)) {
                continue;
            }
            if (!self::isSentenceBoundaryChar($trimmed, $i)) {
                continue;
            }

            $sentence = mb_substr($trimmed, 0, $i + 1);
            if (mb_strlen($sentence) < $length) {
                return $sentence . '...';
            }

            return $sentence;
        }

        return self::truncateContent($trimmed, 200);
    }

    private static function isAbbreviationPeriod(string $text, int $periodIndex): bool
    {
        $before = mb_substr($text, 0, $periodIndex);
        if (!preg_match('/(?:^|[\s("\'(\[])([\p{L}\d.]+)$/u', $before, $matches)) {
            return false;
        }

        $token = $matches[1];

        if (preg_match('/^\d+$/u', $token)) {
            return true;
        }

        $plain = mb_strtolower(str_replace('.', '', $token));
        $abbrevs = ['hz', 'sav', 'ra', 'as', 'vs', 'bkz', 'vb', 'pbuh'];
        if (in_array($plain, $abbrevs, true)) {
            return true;
        }

        return (bool) preg_match('/^(s\.a\.v|r\.a|a\.s)$/iu', $token);
    }

    private static function isSentenceBoundaryChar(string $text, int $index): bool
    {
        $next = mb_substr($text, $index + 1, 1);

        return $next === ''
            || preg_match('/\s/u', $next)
            || in_array($next, ['"', "'", '»', '”', '’'], true);
    }
}
