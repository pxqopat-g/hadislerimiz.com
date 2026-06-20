<?php

declare(strict_types=1);

namespace App;

/**
 * religious_dates sorgularında NULL ve '0000-00-00' tarihlerini güvenli işler.
 * MySQL NO_ZERO_DATE modunda NULLIF(col, '0000-00-00') hata verir.
 */
final class ReligiousDateHelper
{
    public static function sqlEffectiveDate(string $column, string $fallback = 'gregorian_date'): string
    {
        return "IF(
            {$column} IS NULL OR DATE_FORMAT({$column}, '%Y-%m-%d') = '0000-00-00',
            {$fallback},
            {$column}
        )";
    }

    public static function sqlEffectiveStart(string $fallback = 'gregorian_date'): string
    {
        return self::sqlEffectiveDate('start_date', $fallback);
    }

    public static function sqlEffectiveEnd(string $fallback = 'gregorian_date'): string
    {
        return self::sqlEffectiveDate('end_date', $fallback);
    }

    public static function orderByStart(): string
    {
        return 'ORDER BY ' . self::sqlEffectiveStart() . ' ASC, id ASC';
    }
}
