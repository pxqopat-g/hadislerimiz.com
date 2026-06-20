<?php

declare(strict_types=1);

namespace App;

use PDO;
use PDOException;

/**
 * api/database/migrations/ altındaki whitelist SQL dosyalarını güvenli şekilde çalıştırır.
 */
final class MigrationService
{
    private readonly string $migrationsDir;

    public function __construct(?string $projectRoot = null)
    {
        $root = $projectRoot ?? dirname(__DIR__, 2);
        $this->migrationsDir = $root . '/api/database/migrations';
    }

    /**
     * @return list<array{filename: string, applied: bool, applied_at: string|null, applied_by: int|null}>
     */
    public function listMigrations(): array
    {
        $this->ensureTrackingTable();

        $applied = $this->loadAppliedMap();
        $files = $this->discoverMigrationFiles();
        $result = [];

        foreach ($files as $filename) {
            $row = $applied[$filename] ?? null;
            $result[] = [
                'filename' => $filename,
                'applied' => $row !== null,
                'applied_at' => $row['applied_at'] ?? null,
                'applied_by' => isset($row['applied_by']) ? (int) $row['applied_by'] : null,
            ];
        }

        return $result;
    }

    /**
     * @return array{success: bool, logs: list<string>, filename: string}
     */
    public function run(string $filename, int $userId): array
    {
        $logs = [];
        $safeName = $this->resolveAllowedFilename($filename);

        $this->ensureTrackingTable();

        if ($this->isApplied($safeName)) {
            return [
                'success' => false,
                'logs' => ["Bu migration zaten çalıştırılmış: $safeName"],
                'filename' => $safeName,
            ];
        }

        $path = $this->migrationsDir . DIRECTORY_SEPARATOR . $safeName;
        $sql = file_get_contents($path);
        if ($sql === false || trim($sql) === '') {
            return [
                'success' => false,
                'logs' => ['Migration dosyası okunamadı veya boş.'],
                'filename' => $safeName,
            ];
        }

        $pdo = Database::connection();
        $statements = $this->splitStatements($sql);
        $logs[] = count($statements) . ' SQL ifadesi çalıştırılıyor…';

        try {
            foreach ($statements as $index => $statement) {
                $preview = mb_substr(preg_replace('/\s+/', ' ', $statement) ?? $statement, 0, 80);
                $logs[] = sprintf('[%d] %s…', $index + 1, $preview);
                $pdo->exec($statement);
            }

            $stmt = $pdo->prepare(
                'INSERT INTO schema_migrations (filename, applied_by) VALUES (?, ?)'
            );
            $stmt->execute([$safeName, $userId > 0 ? $userId : null]);

            $logs[] = "Tamamlandı: $safeName";

            return ['success' => true, 'logs' => $logs, 'filename' => $safeName];
        } catch (PDOException $e) {
            $logs[] = 'HATA: ' . $e->getMessage();
            $logs[] = 'Not: DDL ifadeleri kısmen uygulanmış olabilir; durumu kontrol edin.';

            return ['success' => false, 'logs' => $logs, 'filename' => $safeName];
        }
    }

    private function ensureTrackingTable(): void
    {
        $pdo = Database::connection();
        $pdo->exec(
            'CREATE TABLE IF NOT EXISTS schema_migrations (
                id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
                filename VARCHAR(255) NOT NULL UNIQUE,
                applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                applied_by INT UNSIGNED NULL,
                KEY idx_applied_at (applied_at DESC)
            )'
        );
    }

    /** @return array<string, array{applied_at: string, applied_by: int|null}> */
    private function loadAppliedMap(): array
    {
        try {
            $stmt = Database::connection()->query(
                'SELECT filename, applied_at, applied_by FROM schema_migrations'
            );
            $map = [];
            foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $row) {
                $map[(string) $row['filename']] = [
                    'applied_at' => (string) $row['applied_at'],
                    'applied_by' => $row['applied_by'] !== null ? (int) $row['applied_by'] : null,
                ];
            }

            return $map;
        } catch (PDOException) {
            return [];
        }
    }

    private function isApplied(string $filename): bool
    {
        $stmt = Database::connection()->prepare(
            'SELECT 1 FROM schema_migrations WHERE filename = ? LIMIT 1'
        );
        $stmt->execute([$filename]);

        return (bool) $stmt->fetch();
    }

    /** @return list<string> */
    private function discoverMigrationFiles(): array
    {
        if (! is_dir($this->migrationsDir)) {
            return [];
        }

        $files = [];
        foreach (scandir($this->migrationsDir) ?: [] as $entry) {
            if ($entry === '.' || $entry === '..') {
                continue;
            }
            if (! str_ends_with(strtolower($entry), '.sql')) {
                continue;
            }
            if (! preg_match('/^\d{3}_[a-z0-9_]+\.sql$/i', $entry)) {
                continue;
            }
            $full = $this->migrationsDir . DIRECTORY_SEPARATOR . $entry;
            if (! is_file($full)) {
                continue;
            }
            $real = realpath($full);
            $realDir = realpath($this->migrationsDir);
            if ($real === false || $realDir === false || ! str_starts_with($real, $realDir . DIRECTORY_SEPARATOR)) {
                continue;
            }
            $files[] = $entry;
        }

        sort($files, SORT_NATURAL);

        return $files;
    }

    private function resolveAllowedFilename(string $filename): string
    {
        if (str_contains($filename, '/') || str_contains($filename, '\\') || str_contains($filename, '..')) {
            throw new \InvalidArgumentException('Geçersiz migration dosya adı.');
        }

        $basename = basename($filename);
        if ($basename === '' || ! preg_match('/^\d{3}_[a-z0-9_]+\.sql$/i', $basename)) {
            throw new \InvalidArgumentException('Geçersiz migration dosya adı.');
        }

        $allowed = $this->discoverMigrationFiles();
        if (! in_array($basename, $allowed, true)) {
            throw new \InvalidArgumentException('Migration dosyası whitelist\'te bulunamadı.');
        }

        return $basename;
    }

    /**
     * @return list<string>
     */
    private function splitStatements(string $sql): array
    {
        $lines = preg_split('/\R/', $sql) ?: [];
        $clean = [];
        foreach ($lines as $line) {
            $trimmed = ltrim($line);
            if (str_starts_with($trimmed, '--')) {
                continue;
            }
            $clean[] = $line;
        }

        $body = trim(implode("\n", $clean));
        if ($body === '') {
            return [];
        }

        $parts = array_map('trim', explode(';', $body));

        return array_values(array_filter($parts, static fn (string $s) => $s !== ''));
    }
}
