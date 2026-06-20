<?php

declare(strict_types=1);

namespace App\Controllers;

use App\CacheInvalidator;
use App\Database;
use App\ReligiousDateHelper;
use App\Response;

final class ReligiousDateAdminController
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

        $dates = array_map([ReligiousDateController::class, 'normalizeRow'], $stmt->fetchAll());
        Response::json(['dates' => $dates]);
    }

    public static function create(): void
    {
        $body = self::body();
        $required = ['name', 'year', 'type', 'start_date', 'end_date', 'hijri_start', 'hijri_end'];
        foreach ($required as $field) {
            if (empty(trim((string) ($body[$field] ?? '')))) {
                Response::error("$field alanı zorunludur");
            }
        }

        $startDate = trim((string) $body['start_date']);
        $endDate = trim((string) $body['end_date']);
        $hijriStart = trim((string) $body['hijri_start']);
        $hijriEnd = trim((string) $body['hijri_end']);

        $stmt = Database::connection()->prepare(
            'INSERT INTO religious_dates
             (hijri_date, hijri_start, hijri_end, gregorian_date, start_date, end_date, name, year, type, celebration_message)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([
            $hijriStart,
            $hijriStart,
            $hijriEnd,
            $startDate,
            $startDate,
            $endDate,
            trim((string) $body['name']),
            (int) $body['year'],
            trim((string) $body['type']),
            isset($body['celebration_message']) ? trim((string) $body['celebration_message']) : null,
        ]);

        CacheInvalidator::religiousToday($startDate);

        Response::json(['id' => (int) Database::connection()->lastInsertId()], 201);
    }

    public static function update(array $params): void
    {
        $id = (int) $params['id'];
        $body = self::body();
        $pdo = Database::connection();

        $existing = $pdo->prepare('SELECT id FROM religious_dates WHERE id = ?');
        $existing->execute([$id]);
        if (!$existing->fetch()) {
            Response::error('Dini gün kaydı bulunamadı', 404);
        }

        $fields = [];
        $values = [];
        foreach (['name', 'type', 'start_date', 'end_date', 'hijri_start', 'hijri_end', 'celebration_message'] as $field) {
            if (!array_key_exists($field, $body)) {
                continue;
            }
            $value = $body[$field];
            if ($field === 'celebration_message') {
                $fields[] = "$field = ?";
                $values[] = $value !== null && $value !== '' ? trim((string) $value) : null;
                continue;
            }
            if ($value === null || trim((string) $value) === '') {
                Response::error("$field alanı boş olamaz");
            }
            $fields[] = "$field = ?";
            $values[] = trim((string) $value);
        }

        if (array_key_exists('start_date', $body)) {
            $fields[] = 'gregorian_date = ?';
            $values[] = trim((string) $body['start_date']);
        }
        if (array_key_exists('hijri_start', $body)) {
            $fields[] = 'hijri_date = ?';
            $values[] = trim((string) $body['hijri_start']);
        }
        if (array_key_exists('year', $body)) {
            $fields[] = 'year = ?';
            $values[] = (int) $body['year'];
        }

        if ($fields === []) {
            Response::error('Güncellenecek alan yok');
        }

        $values[] = $id;
        $pdo->prepare('UPDATE religious_dates SET ' . implode(', ', $fields) . ' WHERE id = ?')->execute($values);

        CacheInvalidator::religiousToday();

        Response::json(['ok' => true]);
    }

    public static function delete(array $params): void
    {
        $id = (int) $params['id'];
        $pdo = Database::connection();

        $existing = $pdo->prepare('SELECT id FROM religious_dates WHERE id = ?');
        $existing->execute([$id]);
        if (!$existing->fetch()) {
            Response::error('Dini gün kaydı bulunamadı', 404);
        }

        $pdo->prepare('DELETE FROM religious_dates WHERE id = ?')->execute([$id]);
        CacheInvalidator::religiousToday();
        Response::json(['ok' => true]);
    }

    /** @return array<string, mixed> */
    private static function body(): array
    {
        $raw = file_get_contents('php://input');
        if ($raw === false || $raw === '') {
            return [];
        }
        $decoded = json_decode($raw, true);
        return is_array($decoded) ? $decoded : [];
    }
}
