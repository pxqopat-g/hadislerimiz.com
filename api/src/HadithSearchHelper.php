<?php

declare(strict_types=1);

namespace App;

final class HadithSearchHelper
{
    private const MIN_TOKEN_LENGTH = 2;

    private static ?bool $fulltextAvailable = null;

    /**
     * BOOLEAN MODE full-text arama ifadesi; çok kısa sorgularda null (LIKE fallback).
     */
    public static function booleanQuery(string $query): ?string
    {
        $query = trim($query);
        if ($query === '') {
            return null;
        }

        $cleaned = preg_replace('/[+\-><()~*"@]+/u', ' ', $query) ?? '';
        $words = preg_split('/\s+/u', $cleaned, -1, PREG_SPLIT_NO_EMPTY) ?: [];
        $tokens = [];
        foreach ($words as $word) {
            if (mb_strlen($word) >= self::MIN_TOKEN_LENGTH) {
                $tokens[] = '+' . $word . '*';
            }
        }

        return $tokens !== [] ? implode(' ', $tokens) : null;
    }

    public static function matchWhere(string $tableAlias = ''): string
    {
        $prefix = $tableAlias !== '' ? $tableAlias . '.' : '';

        return 'MATCH(' . $prefix . 'content, ' . $prefix . 'narrator, ' . $prefix . 'source, '
            . $prefix . 'source_raw) AGAINST(? IN BOOLEAN MODE)';
    }

    public static function fulltextAvailable(\PDO $pdo): bool
    {
        if (self::$fulltextAvailable !== null) {
            return self::$fulltextAvailable;
        }

        try {
            $stmt = $pdo->query(
                "SHOW INDEX FROM hadiths WHERE Key_name = 'ft_hadiths_search'"
            );
            self::$fulltextAvailable = $stmt !== false && $stmt->fetch() !== false;
        } catch (\Throwable) {
            self::$fulltextAvailable = false;
        }

        return self::$fulltextAvailable;
    }

    /**
     * @return array{0: string, 1: list<mixed>}
     */
    public static function buildFilter(string $query, string $tableAlias = '', ?\PDO $pdo = null): array
    {
        $boolean = self::booleanQuery($query);
        if ($boolean !== null && ($pdo === null || self::fulltextAvailable($pdo))) {
            return [self::matchWhere($tableAlias), [$boolean]];
        }

        $like = '%' . $query . '%';
        $prefix = $tableAlias !== '' ? $tableAlias . '.' : '';

        return [
            '(' . $prefix . 'content LIKE ? OR ' . $prefix . 'narrator LIKE ? OR '
            . $prefix . 'source LIKE ? OR ' . $prefix . 'source_raw LIKE ?)',
            [$like, $like, $like, $like],
        ];
    }
}
