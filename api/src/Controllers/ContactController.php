<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Database;
use App\MailHelper;
use App\Response;

final class ContactController
{
    private const MAX_PER_HOUR = 5;

    public static function submit(): void
    {
        self::checkRateLimit();

        $body = json_decode(file_get_contents('php://input') ?: '', true) ?? [];
        $name = trim($body['name'] ?? '');
        $email = trim($body['email'] ?? '');
        $subject = trim($body['subject'] ?? '');
        $message = trim($body['message'] ?? '');

        if ($name === '' || $subject === '' || $message === '') {
            Response::error('Tüm alanları doldurun');
        }
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            Response::error('Geçerli bir e-posta adresi girin');
        }
        if (mb_strlen($message) > 5000) {
            Response::error('Mesaj çok uzun');
        }

        $stmt = Database::connection()->prepare(
            'INSERT INTO feedback_messages (name, email, subject, message) VALUES (?, ?, ?, ?)'
        );
        $stmt->execute([$name, $email, $subject, $message]);

        MailHelper::contactNotification($name, $email, $subject, $message);

        Response::json(['message' => 'Mesajınız alındı'], 201);
    }

    private static function checkRateLimit(): void
    {
        $ip = self::clientIp();
        $pdo = Database::connection();

        try {
            $stmt = $pdo->prepare('SELECT attempt_count, window_start FROM contact_rate_limits WHERE ip_address = ?');
            $stmt->execute([$ip]);
            $row = $stmt->fetch();

            if ($row) {
                $windowStart = strtotime($row['window_start']);
                if (time() - $windowStart < 3600) {
                    if ((int) $row['attempt_count'] >= self::MAX_PER_HOUR) {
                        Response::error('Çok fazla mesaj gönderdiniz. Lütfen bir saat sonra tekrar deneyin.', 429);
                    }
                    $update = $pdo->prepare(
                        'UPDATE contact_rate_limits SET attempt_count = attempt_count + 1 WHERE ip_address = ?'
                    );
                    $update->execute([$ip]);
                } else {
                    $update = $pdo->prepare(
                        'UPDATE contact_rate_limits SET attempt_count = 1, window_start = NOW() WHERE ip_address = ?'
                    );
                    $update->execute([$ip]);
                }
            } else {
                $insert = $pdo->prepare(
                    'INSERT INTO contact_rate_limits (ip_address, attempt_count, window_start) VALUES (?, 1, NOW())'
                );
                $insert->execute([$ip]);
            }
        } catch (\PDOException) {
            // Table may not exist yet; skip rate limiting
        }
    }

    private static function clientIp(): string
    {
        $ip = $_SERVER['HTTP_X_FORWARDED_FOR'] ?? $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0';
        if (str_contains($ip, ',')) {
            $ip = trim(explode(',', $ip)[0]);
        }
        return substr($ip, 0, 45);
    }
}
