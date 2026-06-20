<?php

declare(strict_types=1);

namespace App\Controllers;

use App\AuthMiddleware;
use App\Database;
use App\MailHelper;
use App\Response;
use PDO;

final class CommentController
{
    public static function listForHadith(array $params): void
    {
        $hadithId = (int) ($params['hadithId'] ?? 0);
        if ($hadithId <= 0) {
            Response::error('Geçersiz hadis');
        }

        $stmt = Database::connection()->prepare(
            'SELECT c.id, c.content, c.created_at, c.status,
                    u.display_name, u.first_name, u.avatar_type, u.avatar_value
             FROM hadith_comments c
             JOIN users u ON u.id = c.user_id
             WHERE c.hadith_id = ? AND c.status = ?
             ORDER BY c.created_at DESC'
        );
        $stmt->execute([$hadithId, 'approved']);
        $comments = $stmt->fetchAll(PDO::FETCH_ASSOC);

        Response::json(['comments' => array_map([self::class, 'publicComment'], $comments)]);
    }

    public static function create(array $params, array $user): void
    {
        if (empty($user['email_verified_at'])) {
            Response::error('Yorum yazmak için e-posta adresinizi doğrulayın', 403);
        }

        $hadithId = (int) ($params['hadithId'] ?? 0);
        $body = self::jsonBody();
        $content = trim($body['content'] ?? '');

        if ($hadithId <= 0) {
            Response::error('Geçersiz hadis');
        }
        if ($content === '' || mb_strlen($content) < 3) {
            Response::error('Yorum en az 3 karakter olmalıdır');
        }
        if (mb_strlen($content) > 2000) {
            Response::error('Yorum en fazla 2000 karakter olabilir');
        }

        $pdo = Database::connection();
        $exists = $pdo->prepare('SELECT id FROM hadiths WHERE id = ?');
        $exists->execute([$hadithId]);
        if (!$exists->fetch()) {
            Response::error('Hadis bulunamadı', 404);
        }

        $stmt = $pdo->prepare(
            'INSERT INTO hadith_comments (hadith_id, user_id, content, status) VALUES (?, ?, ?, ?)'
        );
        $stmt->execute([$hadithId, (int) $user['id'], $content, 'pending']);

        MailHelper::newCommentNotification(
            (string) $user['email'],
            isset($user['display_name']) ? (string) $user['display_name'] : null,
            $hadithId,
            $content
        );

        Response::json([
            'message' => 'Yorumunuz gönderildi. Onaylandıktan sonra yayınlanacaktır.',
            'id' => (int) $pdo->lastInsertId(),
        ], 201);
    }

    public static function adminList(): void
    {
        $status = $_GET['status'] ?? 'pending';
        if (!in_array($status, ['pending', 'approved', 'rejected', 'all'], true)) {
            $status = 'pending';
        }

        $sql = 'SELECT c.*, u.display_name, u.email, u.first_name, h.content AS hadith_content
                FROM hadith_comments c
                JOIN users u ON u.id = c.user_id
                JOIN hadiths h ON h.id = c.hadith_id';
        $params = [];
        if ($status !== 'all') {
            $sql .= ' WHERE c.status = ?';
            $params[] = $status;
        }
        $sql .= ' ORDER BY c.created_at DESC LIMIT 200';

        $stmt = Database::connection()->prepare($sql);
        $stmt->execute($params);

        Response::json(['comments' => $stmt->fetchAll(PDO::FETCH_ASSOC)]);
    }

    public static function adminUpdate(array $params, array $user): void
    {
        $id = (int) ($params['id'] ?? 0);
        $body = self::jsonBody();
        $status = $body['status'] ?? '';

        if (!in_array($status, ['approved', 'rejected'], true)) {
            Response::error('Geçersiz durum');
        }

        $stmt = Database::connection()->prepare(
            'UPDATE hadith_comments SET status = ?, reviewed_at = NOW(), reviewed_by = ? WHERE id = ?'
        );
        $stmt->execute([$status, (int) $user['id'], $id]);

        if ($stmt->rowCount() === 0) {
            Response::error('Yorum bulunamadı', 404);
        }

        Response::json(['message' => 'Yorum güncellendi']);
    }

  /** @param array<string, mixed> $row */
    private static function publicComment(array $row): array
    {
        $name = $row['display_name'] ?: $row['first_name'] ?: 'Üye';
        return [
            'id' => (int) $row['id'],
            'content' => $row['content'],
            'created_at' => $row['created_at'],
            'author_name' => $name,
            'avatar_type' => $row['avatar_type'] ?? 'preset',
            'avatar_value' => $row['avatar_value'] ?? 'amber',
        ];
    }

    /** @return array<string, mixed> */
    private static function jsonBody(): array
    {
        $raw = file_get_contents('php://input') ?: '';
        $data = json_decode($raw, true);
        return is_array($data) ? $data : [];
    }
}
