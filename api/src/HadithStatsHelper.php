<?php

declare(strict_types=1);

namespace App;

use PDO;

final class HadithStatsHelper
{
    private const CACHE_KEY = 'hadiths.total_count';

    public static function totalCount(PDO $pdo): int
    {
        $cached = CacheService::get(self::CACHE_KEY);
        if ($cached !== null && isset($cached['count'])) {
            return (int) $cached['count'];
        }

        $count = (int) $pdo->query('SELECT COUNT(*) FROM hadiths')->fetchColumn();
        CacheService::set(self::CACHE_KEY, ['count' => $count], CacheService::daysFromNow(1));

        return $count;
    }

    public static function invalidateTotalCount(): void
    {
        CacheService::forget(self::CACHE_KEY);
    }

    /**
     * @return array{prev_id: ?int, next_id: ?int, position: int, total: int}
     */
    public static function navigation(PDO $pdo, int $id): array
    {
        $prevStmt = $pdo->prepare('SELECT MAX(id) FROM hadiths WHERE id < ?');
        $prevStmt->execute([$id]);
        $prevRaw = $prevStmt->fetchColumn();
        $prevId = $prevRaw !== false && $prevRaw !== null ? (int) $prevRaw : null;

        $nextStmt = $pdo->prepare('SELECT MIN(id) FROM hadiths WHERE id > ?');
        $nextStmt->execute([$id]);
        $nextRaw = $nextStmt->fetchColumn();
        $nextId = $nextRaw !== false && $nextRaw !== null ? (int) $nextRaw : null;

        $total = self::totalCount($pdo);
        $posStmt = $pdo->prepare('SELECT COUNT(*) FROM hadiths WHERE id <= ?');
        $posStmt->execute([$id]);
        $position = (int) $posStmt->fetchColumn();

        return [
            'prev_id' => $prevId,
            'next_id' => $nextId,
            'position' => $position,
            'total' => $total,
        ];
    }
}
