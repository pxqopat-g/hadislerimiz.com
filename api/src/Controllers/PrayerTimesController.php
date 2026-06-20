<?php

declare(strict_types=1);

namespace App\Controllers;

use App\CacheService;
use App\DiyanetClient;
use App\Response;

final class PrayerTimesController
{
    public static function countries(): void
    {
        self::cachedPlace('/api/Place/Countries', 'prayer.countries', 30);
    }

    public static function states(array $params): void
    {
        $countryId = (int) ($params['countryId'] ?? 0);
        if ($countryId <= 0) {
            Response::error('Geçersiz ülke');
        }
        self::cachedPlace("/api/Place/States/{$countryId}", "prayer.states.{$countryId}", 30);
    }

    public static function cities(array $params): void
    {
        $stateId = (int) ($params['stateId'] ?? 0);
        if ($stateId <= 0) {
            Response::error('Geçersiz il');
        }
        self::cachedPlace("/api/Place/Cities/{$stateId}", "prayer.cities.{$stateId}", 30);
    }

    public static function daily(array $params): void
    {
        $cityId = (int) ($params['cityId'] ?? 0);
        if ($cityId <= 0) {
            Response::error('Geçersiz şehir');
        }

        $key = "prayer.daily.{$cityId}." . date('Y-m-d');
        $data = CacheService::remember($key, CacheService::endOfDay(), function () use ($cityId) {
            $client = new DiyanetClient();
            $result = $client->get("/api/PrayerTime/Daily/{$cityId}");
            if ($result === null) {
                Response::error('Namaz vakitleri alınamadı', 502);
            }
            return $result;
        });

        Response::json(['data' => $data]);
    }

    public static function weekly(array $params): void
    {
        $cityId = (int) ($params['cityId'] ?? 0);
        if ($cityId <= 0) {
            Response::error('Geçersiz şehir');
        }

        $key = "prayer.weekly.{$cityId}." . date('Y-W');
        $data = CacheService::remember($key, CacheService::daysFromNow(7), function () use ($cityId) {
            $client = new DiyanetClient();
            $result = $client->get("/api/PrayerTime/Weekly/{$cityId}");
            if ($result === null) {
                Response::error('Haftalık namaz vakitleri alınamadı', 502);
            }
            return $result;
        });

        Response::json(['data' => $data]);
    }

    private static function cachedPlace(string $path, string $cacheKey, int $ttlDays): void
    {
        try {
            $data = CacheService::remember(
                $cacheKey,
                CacheService::daysFromNow($ttlDays),
                function () use ($path) {
                    $client = new DiyanetClient();
                    $result = $client->get($path);
                    if ($result === null) {
                        Response::error('Konum verisi alınamadı', 502);
                    }
                    return $result;
                }
            );
            Response::json(['data' => $data]);
        } catch (\Throwable $e) {
            Response::error($e->getMessage(), 503);
        }
    }
}
