<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Bootstrap;
use App\CacheService;
use App\Database;
use App\ReligiousDateHelper;
use App\Response;

final class ReligiousDateController
{
    public static function index(): void
    {
        $year = isset($_GET['year']) ? (int) $_GET['year'] : null;
        $pdo = Database::connection();
        $order = ReligiousDateHelper::orderByStart();

        if ($year) {
            $stmt = $pdo->prepare(
                "SELECT * FROM religious_dates WHERE year = ? {$order}"
            );
            $stmt->execute([$year]);
        } else {
            $stmt = $pdo->query("SELECT * FROM religious_dates {$order}");
        }

        $dates = array_map([self::class, 'normalizeRow'], $stmt->fetchAll());
        Response::json(['dates' => $dates]);
    }

    public static function years(): void
    {
        $stmt = Database::connection()->query(
            'SELECT DISTINCT year FROM religious_dates ORDER BY year ASC'
        );
        Response::json(['years' => array_column($stmt->fetchAll(), 'year')]);
    }

    public static function today(): void
    {
        $date = isset($_GET['date']) ? trim((string) $_GET['date']) : date('Y-m-d');
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
            Response::error('Geçersiz tarih formatı');
        }

        $cacheKey = 'religious_dates.today.' . $date;
        $data = CacheService::remember($cacheKey, CacheService::endOfDay(), static function () use ($date): array {
            $startExpr = ReligiousDateHelper::sqlEffectiveStart();
            $endExpr = ReligiousDateHelper::sqlEffectiveEnd();
            $order = ReligiousDateHelper::orderByStart();

            $stmt = Database::connection()->prepare(
                "SELECT * FROM religious_dates
                 WHERE {$startExpr} <= ?
                   AND {$endExpr} >= ?
                 {$order}"
            );
            $stmt->execute([$date, $date]);
            $events = array_map([self::class, 'normalizeRow'], $stmt->fetchAll());

            return ['date' => $date, 'events' => $events];
        });

        Response::json($data);
    }

    public static function icalFeed(): void
    {
        $year = isset($_GET['year']) ? (int) $_GET['year'] : (int) date('Y');
        $pdo = Database::connection();
        $order = ReligiousDateHelper::orderByStart();
        $stmt = $pdo->prepare(
            "SELECT * FROM religious_dates WHERE year = ? {$order}"
        );
        $stmt->execute([$year]);
        $rows = array_map([self::class, 'normalizeRow'], $stmt->fetchAll());

        $appUrl = rtrim(Bootstrap::env('APP_URL', 'https://www.hadislerimiz.com'), '/');
        $lines = [
            'BEGIN:VCALENDAR',
            'VERSION:2.0',
            'PRODID:-//Hadislerimiz.com//Dini Gunler//TR',
            'CALSCALE:GREGORIAN',
            'METHOD:PUBLISH',
            'X-WR-CALNAME:Hadislerimiz Dini Günler ' . $year,
        ];

        foreach ($rows as $row) {
            $uid = 'hadislerimiz-' . $row['id'] . '@hadislerimiz.com';
            $start = str_replace('-', '', $row['start_date']);
            $endDate = new \DateTimeImmutable($row['end_date']);
            $endExclusive = $endDate->modify('+1 day')->format('Ymd');
            $summary = self::icalEscape($row['name']);
            $desc = self::icalEscape($row['hijri_start'] . ($row['hijri_end'] !== $row['hijri_start'] ? ' – ' . $row['hijri_end'] : ''));

            $lines[] = 'BEGIN:VEVENT';
            $lines[] = 'UID:' . $uid;
            $lines[] = 'DTSTART;VALUE=DATE:' . $start;
            $lines[] = 'DTEND;VALUE=DATE:' . $endExclusive;
            $lines[] = 'SUMMARY:' . $summary;
            $lines[] = 'DESCRIPTION:' . $desc;
            $lines[] = 'URL:' . $appUrl . '/dini-gunler';
            $lines[] = 'END:VEVENT';
        }

        $lines[] = 'END:VCALENDAR';
        Response::raw(implode("\r\n", $lines) . "\r\n", 'text/calendar; charset=utf-8', [
            'Content-Disposition' => 'attachment; filename="dini-gunler-' . $year . '.ics"',
        ]);
    }

    /** @param array<string, mixed> $row */
    public static function normalizeRow(array $row): array
    {
        $gregorian = self::validDate($row['gregorian_date'] ?? null);

        if (!self::validDate($row['start_date'] ?? null) && $gregorian !== null) {
            $row['start_date'] = $gregorian;
            $row['end_date'] = $gregorian;
        } elseif (!self::validDate($row['end_date'] ?? null) && self::validDate($row['start_date'] ?? null)) {
            $row['end_date'] = $row['start_date'];
        }

        $hijri = self::validHijri($row['hijri_date'] ?? null);
        if (!self::validHijri($row['hijri_start'] ?? null) && $hijri !== null) {
            $row['hijri_start'] = $hijri;
            $row['hijri_end'] = $hijri;
        } elseif (!self::validHijri($row['hijri_end'] ?? null) && self::validHijri($row['hijri_start'] ?? null)) {
            $row['hijri_end'] = $row['hijri_start'];
        }

        $row['gregorian_date'] = $row['start_date'] ?? $gregorian;
        $row['hijri_date'] = $row['hijri_start'] ?? $hijri;

        return $row;
    }

    private static function validDate(mixed $value): ?string
    {
        if (!is_string($value)) {
            return null;
        }
        $value = trim($value);
        if ($value === '' || $value === '0000-00-00') {
            return null;
        }

        return $value;
    }

    private static function validHijri(mixed $value): ?string
    {
        if (!is_string($value)) {
            return null;
        }
        $value = trim($value);

        return $value === '' ? null : $value;
    }

    private static function icalEscape(string $text): string
    {
        return str_replace(["\r\n", "\n", "\r", ',', ';'], ['\n', '\n', '\n', '\,', '\;'], $text);
    }
}
