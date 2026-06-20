<?php

declare(strict_types=1);

namespace App\Controllers;

use App\AuthMiddleware;
use App\Database;
use App\Response;
use PDO;

final class QuranUserController
{
    private const TOTAL_VERSES = 6236;

    public static function listFavoriteVerses(array $params, array $user): void
    {
        $page = max(1, (int) ($_GET['page'] ?? 1));
        $pageSize = min(100, max(1, (int) ($_GET['pageSize'] ?? 20)));
        $offset = ($page - 1) * $pageSize;
        $userId = (int) $user['id'];

        $pdo = Database::connection();
        $translationId = self::resolveUserTranslationId($pdo, $userId);

        $countStmt = $pdo->prepare(
            'SELECT COUNT(*) FROM user_verse_states WHERE user_id = ? AND is_favorite = 1'
        );
        $countStmt->execute([$userId]);
        $count = (int) $countStmt->fetchColumn();

        if ($count === 0) {
            Response::json(['verses' => [], 'count' => 0]);
        }

        $stmt = $pdo->prepare(
            'SELECT v.id, v.surah_id, v.number, v.arabic, vt.text AS translation,
                    s.name AS surah_name, uvs.favorited_at
             FROM user_verse_states uvs
             JOIN verses v ON v.id = uvs.verse_id
             JOIN surahs s ON s.id = v.surah_id
             LEFT JOIN verse_translations vt
               ON vt.verse_id = v.id AND vt.translation_id = ?
             WHERE uvs.user_id = ? AND uvs.is_favorite = 1
             ORDER BY uvs.favorited_at DESC
             LIMIT ? OFFSET ?'
        );
        $stmt->bindValue(1, $translationId, PDO::PARAM_INT);
        $stmt->bindValue(2, $userId, PDO::PARAM_INT);
        $stmt->bindValue(3, $pageSize, PDO::PARAM_INT);
        $stmt->bindValue(4, $offset, PDO::PARAM_INT);
        $stmt->execute();

        $verses = [];
        foreach ($stmt->fetchAll() as $row) {
            $verses[] = [
                'id' => (int) $row['id'],
                'surah_id' => (int) $row['surah_id'],
                'surah_name' => $row['surah_name'],
                'number' => (int) $row['number'],
                'arabic' => $row['arabic'],
                'translation' => $row['translation'] ?? '',
                'favorited_at' => $row['favorited_at'],
            ];
        }

        Response::json(compact('verses', 'count'));
    }

    public static function verseStatesForSurah(array $params, array $user): void
    {
        $surahId = (int) $params['surahId'];
        $userId = (int) $user['id'];

        $stmt = Database::connection()->prepare(
            'SELECT uvs.verse_id, uvs.is_favorite, uvs.is_read, uvs.is_memorized
             FROM user_verse_states uvs
             JOIN verses v ON v.id = uvs.verse_id
             WHERE uvs.user_id = ? AND v.surah_id = ?'
        );
        $stmt->execute([$userId, $surahId]);
        $states = [];
        foreach ($stmt->fetchAll() as $row) {
            $states[(int) $row['verse_id']] = [
                'is_favorite' => (bool) $row['is_favorite'],
                'is_read' => (bool) $row['is_read'],
                'is_memorized' => (bool) $row['is_memorized'],
            ];
        }

        Response::json(['states' => $states]);
    }

    public static function toggleFavorite(array $params, array $user): void
    {
        AuthMiddleware::requireVerifiedEmail($user);
        self::toggleFlag($params, $user, 'is_favorite', 'favorited_at');
    }

    public static function toggleRead(array $params, array $user): void
    {
        AuthMiddleware::requireVerifiedEmail($user);
        self::toggleFlag($params, $user, 'is_read', 'read_at', true);
    }

    public static function toggleMemorized(array $params, array $user): void
    {
        AuthMiddleware::requireVerifiedEmail($user);
        self::toggleFlag($params, $user, 'is_memorized', 'memorized_at');
    }

    public static function stats(array $params, array $user): void
    {
        $userId = (int) $user['id'];
        $pdo = Database::connection();

        $readStmt = $pdo->prepare('SELECT COUNT(*) FROM user_verse_states WHERE user_id = ? AND is_read = 1');
        $readStmt->execute([$userId]);
        $readCount = (int) $readStmt->fetchColumn();

        $memStmt = $pdo->prepare('SELECT COUNT(*) FROM user_verse_states WHERE user_id = ? AND is_memorized = 1');
        $memStmt->execute([$userId]);
        $memorizedCount = (int) $memStmt->fetchColumn();

        $favStmt = $pdo->prepare('SELECT COUNT(*) FROM user_verse_states WHERE user_id = ? AND is_favorite = 1');
        $favStmt->execute([$userId]);
        $favoritesCount = (int) $favStmt->fetchColumn();

        $khatmStmt = $pdo->prepare(
            'SELECT COUNT(*) FROM user_khatm_cycles
             WHERE user_id = ? AND completed_at IS NOT NULL AND cancelled_at IS NULL'
        );
        $khatmStmt->execute([$userId]);
        $completedKhatm = (int) $khatmStmt->fetchColumn();

        $activeStmt = $pdo->prepare(
            'SELECT id, started_at, verses_read_count FROM user_khatm_cycles
             WHERE user_id = ? AND completed_at IS NULL AND cancelled_at IS NULL
             ORDER BY started_at DESC LIMIT 1'
        );
        $activeStmt->execute([$userId]);
        $activeKhatm = $activeStmt->fetch() ?: null;

        $bySurahStmt = $pdo->prepare(
            'SELECT s.id, s.name, s.verse_count,
                    COUNT(DISTINCT CASE WHEN uvs.is_read = 1 THEN uvs.verse_id END) AS read_count,
                    COUNT(DISTINCT CASE WHEN uvs.is_memorized = 1 THEN uvs.verse_id END) AS memorized_count
             FROM surahs s
             LEFT JOIN verses v ON v.surah_id = s.id
             LEFT JOIN user_verse_states uvs ON uvs.verse_id = v.id AND uvs.user_id = ?
             GROUP BY s.id, s.name, s.verse_count
             ORDER BY s.id'
        );
        $bySurahStmt->execute([$userId]);
        $bySurah = array_map(static function (array $row): array {
            return [
                'id' => (int) $row['id'],
                'name' => $row['name'],
                'verse_count' => (int) $row['verse_count'],
                'read_count' => (int) $row['read_count'],
                'memorized_count' => (int) $row['memorized_count'],
            ];
        }, $bySurahStmt->fetchAll());

        Response::json([
            'total_verses' => self::TOTAL_VERSES,
            'read_count' => $readCount,
            'memorized_count' => $memorizedCount,
            'favorites_count' => $favoritesCount,
            'read_percent' => self::TOTAL_VERSES > 0 ? round($readCount / self::TOTAL_VERSES * 100, 1) : 0,
            'memorized_percent' => self::TOTAL_VERSES > 0 ? round($memorizedCount / self::TOTAL_VERSES * 100, 1) : 0,
            'completed_khatm_count' => $completedKhatm,
            'active_khatm' => $activeKhatm,
            'by_surah' => $bySurah,
        ]);
    }

    public static function startKhatm(array $params, array $user): void
    {
        AuthMiddleware::requireVerifiedEmail($user);
        $userId = (int) $user['id'];
        $pdo = Database::connection();

        $pdo->prepare(
            'UPDATE user_khatm_cycles SET cancelled_at = NOW()
             WHERE user_id = ? AND completed_at IS NULL AND cancelled_at IS NULL'
        )->execute([$userId]);

        $pdo->prepare('INSERT INTO user_khatm_cycles (user_id) VALUES (?)')->execute([$userId]);
        $id = (int) $pdo->lastInsertId();

        Response::json([
            'message' => 'Yeni hatim başlatıldı',
            'khatm' => ['id' => $id, 'started_at' => date('Y-m-d H:i:s'), 'verses_read_count' => 0],
        ], 201);
    }

    public static function activeKhatm(array $params, array $user): void
    {
        $stmt = Database::connection()->prepare(
            'SELECT id, started_at, verses_read_count, completed_at
             FROM user_khatm_cycles
             WHERE user_id = ? AND completed_at IS NULL AND cancelled_at IS NULL
             ORDER BY started_at DESC LIMIT 1'
        );
        $stmt->execute([(int) $user['id']]);
        $khatm = $stmt->fetch();
        Response::json(['khatm' => $khatm ?: null]);
    }

    public static function cancelKhatm(array $params, array $user): void
    {
        AuthMiddleware::requireVerifiedEmail($user);
        $userId = (int) $user['id'];
        $pdo = Database::connection();

        $stmt = $pdo->prepare(
            'UPDATE user_khatm_cycles SET cancelled_at = NOW()
             WHERE user_id = ? AND completed_at IS NULL AND cancelled_at IS NULL'
        );
        $stmt->execute([$userId]);

        if ($stmt->rowCount() === 0) {
            Response::error('İptal edilecek aktif hatim bulunamadı', 404);
        }

        Response::json(['message' => 'Hatim iptal edildi']);
    }

    private static function resolveUserTranslationId(PDO $pdo, int $userId): int
    {
        $stmt = $pdo->prepare(
            'SELECT translation_id FROM user_quran_preferences WHERE user_id = ? LIMIT 1'
        );
        $stmt->execute([$userId]);
        $id = (int) $stmt->fetchColumn();
        if ($id > 0) {
            return $id;
        }

        $id = (int) $pdo->query(
            'SELECT id FROM quran_translations WHERE is_default = 1 ORDER BY sort_order, id LIMIT 1'
        )->fetchColumn();
        if ($id > 0) {
            return $id;
        }

        return (int) $pdo->query('SELECT id FROM quran_translations ORDER BY id LIMIT 1')->fetchColumn();
    }

    private static function toggleFlag(
        array $params,
        array $user,
        string $flag,
        string $timestampCol,
        bool $trackKhatm = false
    ): void {
        $verseId = (int) $params['verseId'];
        $userId = (int) $user['id'];
        $pdo = Database::connection();

        $check = $pdo->prepare('SELECT id FROM verses WHERE id = ?');
        $check->execute([$verseId]);
        if (!$check->fetch()) {
            Response::error('Ayet bulunamadı', 404);
        }

        $allowed = ['is_favorite', 'is_read', 'is_memorized'];
        if (!in_array($flag, $allowed, true)) {
            Response::error('Geçersiz işlem');
        }

        $stmt = $pdo->prepare(
            "SELECT $flag FROM user_verse_states WHERE user_id = ? AND verse_id = ?"
        );
        $stmt->execute([$userId, $verseId]);
        $row = $stmt->fetch();
        $newValue = $row ? !(bool) $row[$flag] : true;

        if ($row) {
            $ts = $newValue ? date('Y-m-d H:i:s') : null;
            $upd = $pdo->prepare(
                "UPDATE user_verse_states SET $flag = ?, $timestampCol = ? WHERE user_id = ? AND verse_id = ?"
            );
            $upd->execute([(int) $newValue, $ts, $userId, $verseId]);
        } else {
            $fav = $flag === 'is_favorite' ? (int) $newValue : 0;
            $read = $flag === 'is_read' ? (int) $newValue : 0;
            $mem = $flag === 'is_memorized' ? (int) $newValue : 0;
            $now = date('Y-m-d H:i:s');
            $ins = $pdo->prepare(
                'INSERT INTO user_verse_states
                 (user_id, verse_id, is_favorite, is_read, is_memorized, favorited_at, read_at, memorized_at)
                 VALUES (?, ?, ?, ?, ?,
                   IF(? = 1, ?, NULL),
                   IF(? = 1, ?, NULL),
                   IF(? = 1, ?, NULL))'
            );
            $ins->execute([
                $userId, $verseId, $fav, $read, $mem,
                $fav, $now,
                $read, $now,
                $mem, $now,
            ]);
        }

        if ($trackKhatm && $newValue) {
            self::recordKhatmRead($pdo, $userId, $verseId);
        }

        Response::json([
            'message' => 'Güncellendi',
            $flag => $newValue,
        ]);
    }

    private static function recordKhatmRead(PDO $pdo, int $userId, int $verseId): void
    {
        $stmt = $pdo->prepare(
            'SELECT id FROM user_khatm_cycles
             WHERE user_id = ? AND completed_at IS NULL AND cancelled_at IS NULL
             ORDER BY started_at DESC LIMIT 1'
        );
        $stmt->execute([$userId]);
        $khatmId = (int) $stmt->fetchColumn();
        if ($khatmId === 0) {
            return;
        }

        $ins = $pdo->prepare(
            'INSERT IGNORE INTO user_khatm_verse_reads (khatm_id, verse_id) VALUES (?, ?)'
        );
        $ins->execute([$khatmId, $verseId]);

        $countStmt = $pdo->prepare(
            'SELECT COUNT(*) FROM user_khatm_verse_reads WHERE khatm_id = ?'
        );
        $countStmt->execute([$khatmId]);
        $count = (int) $countStmt->fetchColumn();

        $pdo->prepare('UPDATE user_khatm_cycles SET verses_read_count = ? WHERE id = ?')
            ->execute([$count, $khatmId]);

        if ($count >= self::TOTAL_VERSES) {
            $pdo->prepare('UPDATE user_khatm_cycles SET completed_at = NOW() WHERE id = ?')
                ->execute([$khatmId]);
        }
    }
}
