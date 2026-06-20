<?php

declare(strict_types=1);

namespace App\Controllers;

use App\AuthMiddleware;
use App\Database;
use App\JwtHelper;
use App\MailHelper;
use App\Response;

final class AuthController
{
    private const PRESET_AVATARS = ['amber', 'emerald', 'sky', 'violet', 'rose', 'orange', 'teal', 'indigo'];

    public static function register(): void
    {
        $body = self::jsonBody();
        $email = trim($body['email'] ?? '');
        $password = $body['password'] ?? '';
        $displayName = trim($body['display_name'] ?? '');

        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            Response::error('Geçerli bir e-posta adresi girin');
        }
        if (strlen($password) < 8) {
            Response::error('Şifre en az 8 karakter olmalıdır');
        }

        $pdo = Database::connection();
        $exists = $pdo->prepare('SELECT id FROM users WHERE email = ?');
        $exists->execute([$email]);
        if ($exists->fetch()) {
            Response::error('Bu e-posta adresi zaten kayıtlı', 409);
        }

        $token = bin2hex(random_bytes(32));
        $stmt = $pdo->prepare(
            'INSERT INTO users (email, password_hash, display_name, verification_token, avatar_value)
             VALUES (?, ?, ?, ?, ?)'
        );
        $stmt->execute([
            $email,
            password_hash($password, PASSWORD_BCRYPT),
            $displayName ?: null,
            $token,
            'amber',
        ]);

        MailHelper::verificationEmail($email, $token);
        MailHelper::userRegisteredNotification($email, $displayName ?: null);

        Response::json([
            'message' => 'Kayıt başarılı. Lütfen e-posta adresinizi doğrulayın.',
        ], 201);
    }

    public static function login(): void
    {
        $body = self::jsonBody();
        $email = trim($body['email'] ?? '');
        $password = $body['password'] ?? '';

        $stmt = Database::connection()->prepare('SELECT * FROM users WHERE email = ? LIMIT 1');
        $stmt->execute([$email]);
        $user = $stmt->fetch();

        if (!$user || !password_verify($password, $user['password_hash'])) {
            Response::error('E-posta veya şifre hatalı', 401);
        }
        if (!(int) $user['is_active']) {
            Response::error('Hesabınız devre dışı bırakılmış', 403);
        }

        Database::connection()
            ->prepare('UPDATE users SET last_active_at = NOW() WHERE id = ?')
            ->execute([(int) $user['id']]);

        $token = JwtHelper::encode(['sub' => (int) $user['id'], 'role' => $user['role']]);

        Response::json([
            'token' => $token,
            'user' => AuthMiddleware::publicUser($user),
        ]);
    }

    public static function verifyEmail(): void
    {
        $body = self::jsonBody();
        $token = trim($body['token'] ?? '');

        $pdo = Database::connection();
        $stmt = $pdo->prepare('SELECT id FROM users WHERE verification_token = ? LIMIT 1');
        $stmt->execute([$token]);
        $user = $stmt->fetch();

        if (!$user) {
            Response::error('Geçersiz doğrulama bağlantısı', 400);
        }

        $update = $pdo->prepare(
            'UPDATE users SET email_verified_at = NOW(), verification_token = NULL WHERE id = ?'
        );
        $update->execute([(int) $user['id']]);

        Response::json(['message' => 'E-posta adresiniz doğrulandı']);
    }

    public static function resendVerification(array $params, array $user): void
    {
        if (!empty($user['email_verified_at'])) {
            Response::error('E-posta adresiniz zaten doğrulanmış');
        }

        $token = bin2hex(random_bytes(32));
        $stmt = Database::connection()->prepare(
            'UPDATE users SET verification_token = ? WHERE id = ?'
        );
        $stmt->execute([$token, (int) $user['id']]);

        MailHelper::verificationEmail($user['email'], $token);
        Response::json(['message' => 'Doğrulama e-postası gönderildi']);
    }

    public static function forgotPassword(): void
    {
        $body = self::jsonBody();
        $email = trim($body['email'] ?? '');

        $pdo = Database::connection();
        $stmt = $pdo->prepare('SELECT id FROM users WHERE email = ? LIMIT 1');
        $stmt->execute([$email]);
        $user = $stmt->fetch();

        if ($user) {
            $token = bin2hex(random_bytes(32));
            $update = $pdo->prepare(
                'UPDATE users SET reset_token = ?, reset_expires_at = DATE_ADD(NOW(), INTERVAL 1 HOUR) WHERE id = ?'
            );
            $update->execute([$token, (int) $user['id']]);
            MailHelper::resetPasswordEmail($email, $token);
        }

        Response::json(['message' => 'Şifre sıfırlama bağlantısı gönderildi (e-posta kayıtlıysa)']);
    }

    public static function resetPassword(): void
    {
        $body = self::jsonBody();
        $token = trim($body['token'] ?? '');
        $password = $body['password'] ?? '';

        if (strlen($password) < 8) {
            Response::error('Şifre en az 8 karakter olmalıdır');
        }

        $pdo = Database::connection();
        $stmt = $pdo->prepare(
            'SELECT id FROM users WHERE reset_token = ? AND reset_expires_at > NOW() LIMIT 1'
        );
        $stmt->execute([$token]);
        $user = $stmt->fetch();

        if (!$user) {
            Response::error('Geçersiz veya süresi dolmuş sıfırlama bağlantısı', 400);
        }

        $update = $pdo->prepare(
            'UPDATE users SET password_hash = ?, reset_token = NULL, reset_expires_at = NULL WHERE id = ?'
        );
        $update->execute([password_hash($password, PASSWORD_BCRYPT), (int) $user['id']]);

        Response::json(['message' => 'Şifreniz güncellendi']);
    }

    public static function confirmEmailChange(): void
    {
        $body = self::jsonBody();
        $token = trim($body['token'] ?? '');

        $pdo = Database::connection();
        $stmt = $pdo->prepare(
            'SELECT id, pending_email FROM users
             WHERE email_change_token = ? AND email_change_expires_at > NOW() LIMIT 1'
        );
        $stmt->execute([$token]);
        $user = $stmt->fetch();

        if (!$user || empty($user['pending_email'])) {
            Response::error('Geçersiz veya süresi dolmuş e-posta değişiklik bağlantısı', 400);
        }

        $check = $pdo->prepare('SELECT id FROM users WHERE email = ? AND id != ?');
        $check->execute([$user['pending_email'], (int) $user['id']]);
        if ($check->fetch()) {
            Response::error('Bu e-posta adresi kullanımda', 409);
        }

        $update = $pdo->prepare(
            'UPDATE users SET email = ?, pending_email = NULL, email_change_token = NULL,
             email_change_expires_at = NULL, email_verified_at = NOW() WHERE id = ?'
        );
        $update->execute([$user['pending_email'], (int) $user['id']]);

        Response::json(['message' => 'E-posta adresiniz güncellendi']);
    }

    public static function me(array $params, array $user): void
    {
        Response::json(['user' => AuthMiddleware::publicUser($user)]);
    }

    public static function updateMe(array $params, array $user): void
    {
        $body = self::jsonBody();
        $displayName = trim($body['display_name'] ?? $user['display_name'] ?? '');
        $firstName = trim($body['first_name'] ?? $user['first_name'] ?? '');
        $lastName = trim($body['last_name'] ?? $user['last_name'] ?? '');
        $phone = trim($body['phone'] ?? $user['phone'] ?? '');
        $bio = trim($body['bio'] ?? $user['bio'] ?? '');

        $stmt = Database::connection()->prepare(
            'UPDATE users SET display_name = ?, first_name = ?, last_name = ?, phone = ?, bio = ? WHERE id = ?'
        );
        $stmt->execute([
            $displayName ?: null,
            $firstName ?: null,
            $lastName ?: null,
            $phone ?: null,
            $bio ?: null,
            (int) $user['id'],
        ]);

        $fresh = Database::connection()->prepare('SELECT * FROM users WHERE id = ?');
        $fresh->execute([(int) $user['id']]);
        Response::json(['user' => AuthMiddleware::publicUser($fresh->fetch())]);
    }

    public static function requestEmailChange(array $params, array $user): void
    {
        $body = self::jsonBody();
        $newEmail = trim($body['email'] ?? '');

        if (!filter_var($newEmail, FILTER_VALIDATE_EMAIL)) {
            Response::error('Geçerli bir e-posta adresi girin');
        }
        if ($newEmail === $user['email']) {
            Response::error('Yeni e-posta mevcut adresinizle aynı');
        }

        $pdo = Database::connection();
        $check = $pdo->prepare('SELECT id FROM users WHERE email = ? AND id != ?');
        $check->execute([$newEmail, (int) $user['id']]);
        if ($check->fetch()) {
            Response::error('Bu e-posta adresi kullanımda', 409);
        }

        $token = bin2hex(random_bytes(32));
        $stmt = $pdo->prepare(
            'UPDATE users SET pending_email = ?, email_change_token = ?,
             email_change_expires_at = DATE_ADD(NOW(), INTERVAL 24 HOUR) WHERE id = ?'
        );
        $stmt->execute([$newEmail, $token, (int) $user['id']]);

        MailHelper::emailChangeEmail($newEmail, $token);
        Response::json(['message' => 'Doğrulama bağlantısı yeni e-posta adresinize gönderildi']);
    }

    public static function updateAvatarPreset(array $params, array $user): void
    {
        $body = self::jsonBody();
        $preset = $body['preset'] ?? '';

        if (!in_array($preset, self::PRESET_AVATARS, true)) {
            Response::error('Geçersiz avatar seçimi');
        }

        $stmt = Database::connection()->prepare(
            'UPDATE users SET avatar_type = ?, avatar_value = ? WHERE id = ?'
        );
        $stmt->execute(['preset', $preset, (int) $user['id']]);

        $fresh = Database::connection()->prepare('SELECT * FROM users WHERE id = ?');
        $fresh->execute([(int) $user['id']]);
        Response::json(['user' => AuthMiddleware::publicUser($fresh->fetch())]);
    }

    public static function uploadAvatar(array $params, array $user): void
    {
        if (empty($_FILES['avatar']) || $_FILES['avatar']['error'] !== UPLOAD_ERR_OK) {
            Response::error('Dosya yüklenemedi');
        }

        $file = $_FILES['avatar'];
        if ($file['size'] > 2 * 1024 * 1024) {
            Response::error('Dosya boyutu en fazla 2MB olabilir');
        }

        $finfo = new \finfo(FILEINFO_MIME_TYPE);
        $mime = $finfo->file($file['tmp_name']);
        $allowed = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];

        if (!isset($allowed[$mime])) {
            Response::error('Yalnızca JPG, PNG veya WebP yükleyebilirsiniz');
        }

        $uploadDir = dirname(__DIR__, 2) . '/public/uploads/avatars';
        if (!is_dir($uploadDir)) {
            mkdir($uploadDir, 0755, true);
        }

        $filename = 'user_' . (int) $user['id'] . '_' . bin2hex(random_bytes(8)) . '.' . $allowed[$mime];
        $dest = $uploadDir . '/' . $filename;

        if (!move_uploaded_file($file['tmp_name'], $dest)) {
            Response::error('Dosya kaydedilemedi');
        }

        $relativePath = '/uploads/avatars/' . $filename;
        $stmt = Database::connection()->prepare(
            'UPDATE users SET avatar_type = ?, avatar_value = ? WHERE id = ?'
        );
        $stmt->execute(['upload', $relativePath, (int) $user['id']]);

        $fresh = Database::connection()->prepare('SELECT * FROM users WHERE id = ?');
        $fresh->execute([(int) $user['id']]);
        Response::json(['user' => AuthMiddleware::publicUser($fresh->fetch())]);
    }

    public static function changePassword(array $params, array $user): void
    {
        $body = self::jsonBody();
        $current = $body['current_password'] ?? '';
        $newPassword = $body['new_password'] ?? '';

        $stmt = Database::connection()->prepare('SELECT password_hash FROM users WHERE id = ?');
        $stmt->execute([(int) $user['id']]);
        $row = $stmt->fetch();

        if (!$row || !password_verify($current, $row['password_hash'])) {
            Response::error('Mevcut şifre hatalı', 401);
        }
        if (strlen($newPassword) < 8) {
            Response::error('Yeni şifre en az 8 karakter olmalıdır');
        }

        $update = Database::connection()->prepare('UPDATE users SET password_hash = ? WHERE id = ?');
        $update->execute([password_hash($newPassword, PASSWORD_BCRYPT), (int) $user['id']]);

        Response::json(['message' => 'Şifre güncellendi']);
    }

    public static function updateNotificationPreferences(array $params, array $user): void
    {
        $body = self::jsonBody();
        $reengagement = array_key_exists('email_notify_reengagement', $body)
            ? (int) (bool) $body['email_notify_reengagement']
            : (int) (bool) ($user['email_notify_reengagement'] ?? true);
        $weeklyStats = array_key_exists('email_notify_weekly_stats', $body)
            ? (int) (bool) $body['email_notify_weekly_stats']
            : (int) (bool) ($user['email_notify_weekly_stats'] ?? false);

        $stmt = Database::connection()->prepare(
            'UPDATE users SET email_notify_reengagement = ?, email_notify_weekly_stats = ? WHERE id = ?'
        );
        $stmt->execute([$reengagement, $weeklyStats, (int) $user['id']]);

        $fresh = Database::connection()->prepare('SELECT * FROM users WHERE id = ?');
        $fresh->execute([(int) $user['id']]);
        Response::json(['user' => AuthMiddleware::publicUser($fresh->fetch())]);
    }

    public static function deleteAccount(array $params, array $user): void
    {
        if (in_array($user['role'], ['admin', 'super_admin'], true)) {
            Response::error('Yönetici hesapları bu yolla silinemez');
        }

        $body = self::jsonBody();
        $password = $body['password'] ?? '';

        $stmt = Database::connection()->prepare('SELECT password_hash, avatar_type, avatar_value FROM users WHERE id = ?');
        $stmt->execute([(int) $user['id']]);
        $row = $stmt->fetch();

        if (!$row || !password_verify($password, $row['password_hash'])) {
            Response::error('Şifre hatalı', 401);
        }

        if (($row['avatar_type'] ?? '') === 'upload' && !empty($row['avatar_value'])) {
            $path = dirname(__DIR__, 2) . '/public' . $row['avatar_value'];
            if (is_file($path)) {
                @unlink($path);
            }
        }

        MailHelper::accountDeletedNotification(
            (string) $user['email'],
            isset($user['display_name']) ? (string) $user['display_name'] : null
        );

        Database::connection()
            ->prepare('DELETE FROM users WHERE id = ?')
            ->execute([(int) $user['id']]);

        Response::json(['message' => 'Hesabınız kalıcı olarak silindi']);
    }

    public static function logout(): void
    {
        Response::json(['message' => 'Çıkış yapıldı']);
    }

    /** @return array<string, mixed> */
    private static function jsonBody(): array
    {
        $raw = file_get_contents('php://input') ?: '';
        $data = json_decode($raw, true);
        return is_array($data) ? $data : [];
    }
}
