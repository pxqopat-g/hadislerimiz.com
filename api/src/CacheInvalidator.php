<?php

declare(strict_types=1);

namespace App;

final class CacheInvalidator
{
    public static function categories(): void
    {
        CacheService::forget('categories.index');
        CacheService::forget('categories.grouped');
    }

    public static function tags(?string $type = null): void
    {
        if ($type === null || $type === 'collection') {
            CacheService::forget('tags.collection');
        }
        if ($type === null || $type === 'narrator') {
            CacheService::forget('tags.narrator.letters');
        }
    }

    public static function religiousToday(?string $date = null): void
    {
        if ($date !== null) {
            CacheService::forget('religious_dates.today.' . $date);
        }
        CacheService::forget('religious_dates.today.' . date('Y-m-d'));
    }

    public static function hadiths(): void
    {
        HadithStatsHelper::invalidateTotalCount();
    }
}
