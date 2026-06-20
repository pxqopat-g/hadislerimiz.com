<?php

declare(strict_types=1);

namespace App;

use PDO;

final class CacheService
{
    public static function get(string $key): ?array
    {
        $stmt = Database::connection()->prepare(
            'SELECT cache_data FROM api_cache WHERE cache_key = ? AND expires_at > NOW() LIMIT 1'
        );
        $stmt->execute([$key]);
        $row = $stmt->fetch();

        if (!$row) {
            return null;
        }

        $data = json_decode($row['cache_data'], true);
        return is_array($data) ? $data : null;
    }

    public static function set(string $key, array $data, \DateTimeInterface $expiresAt): void
    {
        $stmt = Database::connection()->prepare(
            'INSERT INTO api_cache (cache_key, cache_data, expires_at)
             VALUES (?, ?, ?)
             ON DUPLICATE KEY UPDATE cache_data = VALUES(cache_data), expires_at = VALUES(expires_at)'
        );
        $stmt->execute([
            $key,
            json_encode($data, JSON_UNESCAPED_UNICODE),
            $expiresAt->format('Y-m-d H:i:s'),
        ]);
    }

    public static function remember(string $key, \DateTimeInterface $expiresAt, callable $callback): array
    {
        $cached = self::get($key);
        if ($cached !== null) {
            return $cached;
        }

        $data = $callback();
        if (!is_array($data)) {
            throw new \RuntimeException('Cache callback must return array');
        }

        self::set($key, $data, $expiresAt);
        return $data;
    }

    public static function forget(string $key): void
    {
        $stmt = Database::connection()->prepare('DELETE FROM api_cache WHERE cache_key = ?');
        $stmt->execute([$key]);
    }

    public static function purgeExpired(): void
    {
        Database::connection()->exec('DELETE FROM api_cache WHERE expires_at <= NOW()');
    }

    public static function endOfDay(): \DateTimeImmutable
    {
        return (new \DateTimeImmutable('today'))->modify('+1 day')->modify('-1 second');
    }

    public static function daysFromNow(int $days): \DateTimeImmutable
    {
        return new \DateTimeImmutable("+{$days} days");
    }
}
