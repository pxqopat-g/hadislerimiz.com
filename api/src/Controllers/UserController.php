<?php

declare(strict_types=1);

namespace App\Controllers;

use App\AuthMiddleware;
use App\Database;
use App\HadithHelper;
use App\HadithEnricher;
use App\HadithStatsHelper;
use App\Response;
use PDO;

final class UserController
{
    public static function listFavorites(array $params, array $user): void
    {
        $page = max(1, (int) ($_GET['page'] ?? 1));
        $pageSize = min(100, max(1, (int) ($_GET['pageSize'] ?? 20)));
        $offset = ($page - 1) * $pageSize;
        $userId = (int) $user['id'];

        $pdo = Database::connection();
        $countStmt = $pdo->prepare('SELECT COUNT(*) FROM user_favorites WHERE user_id = ?');
        $countStmt->execute([$userId]);
        $count = (int) $countStmt->fetchColumn();

        $favStmt = $pdo->prepare(
            'SELECT hadith_id FROM user_favorites WHERE user_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?'
        );
        $favStmt->bindValue(1, $userId, PDO::PARAM_INT);
        $favStmt->bindValue(2, $pageSize, PDO::PARAM_INT);
        $favStmt->bindValue(3, $offset, PDO::PARAM_INT);
        $favStmt->execute();
        $ids = array_column($favStmt->fetchAll(), 'hadith_id');

        if ($ids === []) {
            Response::json(['hadiths' => [], 'count' => $count]);
        }

        $placeholders = implode(',', array_fill(0, count($ids), '?'));
        $sql = HadithHelper::selectListWithHonorific("h.id IN ($placeholders)");
        $stmt = $pdo->prepare($sql);
        $stmt->execute($ids);
        $byId = [];
        foreach ($stmt->fetchAll() as $row) {
            $byId[(int) $row['id']] = HadithHelper::mapListRow($row);
        }
        $hadiths = array_values(array_filter(array_map(function ($id) use ($byId) {
            $hadith = $byId[(int) $id] ?? null;
            if ($hadith === null) {
                return null;
            }

            return $hadith;
        }, $ids)));

        HadithEnricher::attachMeta($pdo, $hadiths);

        Response::json(compact('hadiths', 'count'));
    }

    public static function addFavorite(array $params, array $user): void
    {
        AuthMiddleware::requireVerifiedEmail($user);

        $body = json_decode(file_get_contents('php://input') ?: '', true) ?? [];
        $hadithId = (int) ($body['hadith_id'] ?? 0);

        if ($hadithId <= 0) {
            Response::error('Geçersiz hadis');
        }

        $pdo = Database::connection();
        $check = $pdo->prepare('SELECT id FROM hadiths WHERE id = ?');
        $check->execute([$hadithId]);
        if (!$check->fetch()) {
            Response::error('Hadis bulunamadı', 404);
        }

        $stmt = $pdo->prepare(
            'INSERT IGNORE INTO user_favorites (user_id, hadith_id) VALUES (?, ?)'
        );
        $stmt->execute([(int) $user['id'], $hadithId]);

        Response::json(['message' => 'Favorilere eklendi'], 201);
    }

    public static function removeFavorite(array $params, array $user): void
    {
        $hadithId = (int) $params['hadithId'];
        $stmt = Database::connection()->prepare(
            'DELETE FROM user_favorites WHERE user_id = ? AND hadith_id = ?'
        );
        $stmt->execute([(int) $user['id'], $hadithId]);
        Response::json(['message' => 'Favorilerden kaldırıldı']);
    }

    public static function isFavorite(array $params, array $user): void
    {
        $hadithId = (int) $params['hadithId'];
        $stmt = Database::connection()->prepare(
            'SELECT 1 FROM user_favorites WHERE user_id = ? AND hadith_id = ?'
        );
        $stmt->execute([(int) $user['id'], $hadithId]);
        Response::json(['is_favorite' => (bool) $stmt->fetch()]);
    }

    public static function listHistory(array $params, array $user): void
    {
        $page = max(1, (int) ($_GET['page'] ?? 1));
        $pageSize = min(100, max(1, (int) ($_GET['pageSize'] ?? $_GET['limit'] ?? 20)));
        $offset = ($page - 1) * $pageSize;
        $userId = (int) $user['id'];

        $pdo = Database::connection();

        $countStmt = $pdo->prepare(
            'SELECT COUNT(DISTINCT hadith_id) FROM user_reading_history WHERE user_id = ?'
        );
        $countStmt->execute([$userId]);
        $count = (int) $countStmt->fetchColumn();

        if ($count === 0) {
            Response::json(['history' => [], 'count' => 0]);
        }

        $histStmt = $pdo->prepare(
            'SELECT hadith_id, MAX(viewed_at) AS viewed_at
             FROM user_reading_history
             WHERE user_id = ?
             GROUP BY hadith_id
             ORDER BY viewed_at DESC
             LIMIT ? OFFSET ?'
        );
        $histStmt->bindValue(1, $userId, PDO::PARAM_INT);
        $histStmt->bindValue(2, $pageSize, PDO::PARAM_INT);
        $histStmt->bindValue(3, $offset, PDO::PARAM_INT);
        $histStmt->execute();
        $historyRows = $histStmt->fetchAll();

        if ($historyRows === []) {
            Response::json(['history' => [], 'count' => $count]);
        }

        $ids = array_column($historyRows, 'hadith_id');
        $placeholders = implode(',', array_fill(0, count($ids), '?'));
        $sql = HadithHelper::selectListWithHonorific("h.id IN ($placeholders)");
        $stmt = $pdo->prepare($sql);
        $stmt->execute($ids);
        $byId = [];
        foreach ($stmt->fetchAll() as $row) {
            $byId[(int) $row['id']] = HadithHelper::mapListRow($row);
        }

        $history = [];
        foreach ($historyRows as $hr) {
            $hid = (int) $hr['hadith_id'];
            if (isset($byId[$hid])) {
                $history[] = [
                    'hadith' => $byId[$hid],
                    'viewed_at' => $hr['viewed_at'],
                ];
            }
        }

        $hadithList = array_map(static fn (array $h) => $h['hadith'], $history);
        HadithEnricher::attachMeta($pdo, $hadithList);
        foreach ($history as $i => $entry) {
            $history[$i]['hadith'] = $hadithList[$i];
        }

        Response::json(compact('history', 'count'));
    }

    public static function addHistory(array $params, array $user): void
    {
        $body = json_decode(file_get_contents('php://input') ?: '', true) ?? [];
        $hadithId = (int) ($body['hadith_id'] ?? 0);

        if ($hadithId <= 0) {
            Response::error('Geçersiz hadis');
        }

        $pdo = Database::connection();
        $userId = (int) $user['id'];

        $stmt = $pdo->prepare(
            'INSERT INTO user_reading_history (user_id, hadith_id) VALUES (?, ?)'
        );
        $stmt->execute([$userId, $hadithId]);

        // Keep last 200 records per user
        $pdo->prepare(
            'DELETE FROM user_reading_history
             WHERE user_id = ? AND id NOT IN (
               SELECT id FROM (
                 SELECT id FROM user_reading_history
                 WHERE user_id = ? ORDER BY viewed_at DESC LIMIT 200
               ) AS recent
             )'
        )->execute([$userId, $userId]);

        Response::json(['message' => 'Geçmişe eklendi'], 201);
    }

    public static function updatePrayerPreference(array $params, array $user): void
    {
        $body = json_decode(file_get_contents('php://input') ?: '', true) ?? [];
        $countryId = (int) ($body['country_id'] ?? 0);
        $stateId = (int) ($body['state_id'] ?? 0);
        $cityId = (int) ($body['city_id'] ?? 0);
        $countryName = trim($body['country_name'] ?? '');
        $stateName = trim($body['state_name'] ?? '');
        $cityName = trim($body['city_name'] ?? '');

        if ($countryId <= 0 || $stateId <= 0 || $cityId <= 0) {
            Response::error('Geçerli bir konum seçin');
        }

        $stmt = Database::connection()->prepare(
            'UPDATE users SET prayer_country_id = ?, prayer_state_id = ?, prayer_city_id = ?,
             prayer_country_name = ?, prayer_state_name = ?, prayer_city_name = ? WHERE id = ?'
        );
        $stmt->execute([
            $countryId,
            $stateId,
            $cityId,
            $countryName ?: null,
            $stateName ?: null,
            $cityName ?: null,
            (int) $user['id'],
        ]);

        $fresh = Database::connection()->prepare('SELECT * FROM users WHERE id = ?');
        $fresh->execute([(int) $user['id']]);
        Response::json(['user' => AuthMiddleware::publicUser($fresh->fetch())]);
    }

    public static function updateReadingPreferences(array $params, array $user): void
    {
        $body = json_decode(file_get_contents('php://input') ?: '', true) ?? [];
        $hadithPrompt = array_key_exists('hadith_resume_prompt_enabled', $body)
            ? (int) (bool) $body['hadith_resume_prompt_enabled']
            : (int) (bool) ($user['hadith_resume_prompt_enabled'] ?? true);
        $quranAuto = array_key_exists('quran_auto_resume_enabled', $body)
            ? (int) (bool) $body['quran_auto_resume_enabled']
            : (int) (bool) ($user['quran_auto_resume_enabled'] ?? true);

        $stmt = Database::connection()->prepare(
            'UPDATE users SET hadith_resume_prompt_enabled = ?, quran_auto_resume_enabled = ? WHERE id = ?'
        );
        $stmt->execute([$hadithPrompt, $quranAuto, (int) $user['id']]);

        $fresh = Database::connection()->prepare('SELECT * FROM users WHERE id = ?');
        $fresh->execute([(int) $user['id']]);
        Response::json(['user' => AuthMiddleware::publicUser($fresh->fetch())]);
    }

    public static function stats(array $params, array $user): void
    {
        $userId = (int) $user['id'];

        try {
            $pdo = Database::connection();

            $totalHadiths = HadithStatsHelper::totalCount($pdo);

            $uniqueStmt = $pdo->prepare(
                'SELECT COUNT(DISTINCT hadith_id) FROM user_reading_history WHERE user_id = ?'
            );
            $uniqueStmt->execute([$userId]);
            $uniqueRead = (int) $uniqueStmt->fetchColumn();

            $todayStmt = $pdo->prepare(
                'SELECT COUNT(DISTINCT hadith_id) FROM user_reading_history
                 WHERE user_id = ? AND DATE(viewed_at) = CURDATE()'
            );
            $todayStmt->execute([$userId]);
            $readToday = (int) $todayStmt->fetchColumn();

            $favStmt = $pdo->prepare('SELECT COUNT(*) FROM user_favorites WHERE user_id = ?');
            $favStmt->execute([$userId]);
            $favoritesCount = (int) $favStmt->fetchColumn();

            // read_count: MySQL reserved word "read" must not be used as column alias
            $catStmt = $pdo->prepare(
                'SELECT c.id AS category_id, c.name,
                        COUNT(DISTINCT h.id) AS total,
                        COUNT(DISTINCT urh.hadith_id) AS read_count
                 FROM hadith_categories c
                 INNER JOIN hadiths h ON h.category_id = c.id
                 LEFT JOIN user_reading_history urh ON urh.hadith_id = h.id AND urh.user_id = ?
                 GROUP BY c.id, c.name
                 HAVING COUNT(DISTINCT h.id) > 0
                 ORDER BY c.name ASC'
            );
            $catStmt->execute([$userId]);
            $byCategory = array_map(static function (array $row): array {
                return [
                    'category_id' => (int) $row['category_id'],
                    'name' => $row['name'],
                    'total' => (int) $row['total'],
                    'read' => (int) $row['read_count'],
                ];
            }, $catStmt->fetchAll());

            Response::json([
                'total_hadiths' => $totalHadiths,
                'unique_read' => $uniqueRead,
                'read_today' => $readToday,
                'favorites_count' => $favoritesCount,
                'by_category' => $byCategory,
            ]);
        } catch (\PDOException $e) {
            error_log('UserController::stats failed: ' . $e->getMessage());
            Response::error('İstatistikler alınamadı', 500);
        }
    }

    public static function isInHistory(array $params, array $user): void
    {
        $hadithId = (int) ($params['hadithId'] ?? 0);
        if ($hadithId <= 0) {
            Response::error('Geçersiz hadis');
        }

        $stmt = Database::connection()->prepare(
            'SELECT 1 FROM user_reading_history WHERE user_id = ? AND hadith_id = ? LIMIT 1'
        );
        $stmt->execute([(int) $user['id'], $hadithId]);

        Response::json(['read' => (bool) $stmt->fetch()]);
    }

    public static function removeHistory(array $params, array $user): void
    {
        $hadithId = (int) ($params['hadithId'] ?? 0);
        if ($hadithId <= 0) {
            Response::error('Geçersiz hadis');
        }

        $stmt = Database::connection()->prepare(
            'DELETE FROM user_reading_history WHERE user_id = ? AND hadith_id = ?'
        );
        $stmt->execute([(int) $user['id'], $hadithId]);

        Response::json(['message' => 'Okundu işareti kaldırıldı']);
    }

    public static function batchHadithStatus(array $params, array $user): void
    {
        $raw = trim($_GET['ids'] ?? '');
        if ($raw === '') {
            Response::json(['favorites' => [], 'history' => []]);
        }

        $ids = array_values(array_unique(array_filter(
            array_map('intval', explode(',', $raw)),
            static fn (int $id) => $id > 0
        )));

        if ($ids === []) {
            Response::json(['favorites' => [], 'history' => []]);
        }

        $ids = array_slice($ids, 0, 100);
        $userId = (int) $user['id'];
        $pdo = Database::connection();
        $placeholders = implode(',', array_fill(0, count($ids), '?'));

        $favStmt = $pdo->prepare(
            "SELECT hadith_id FROM user_favorites WHERE user_id = ? AND hadith_id IN ($placeholders)"
        );
        $favStmt->execute(array_merge([$userId], $ids));
        $favorites = array_map('intval', array_column($favStmt->fetchAll(), 'hadith_id'));

        $histStmt = $pdo->prepare(
            "SELECT DISTINCT hadith_id FROM user_reading_history WHERE user_id = ? AND hadith_id IN ($placeholders)"
        );
        $histStmt->execute(array_merge([$userId], $ids));
        $history = array_map('intval', array_column($histStmt->fetchAll(), 'hadith_id'));

        Response::json(compact('favorites', 'history'));
    }
}
