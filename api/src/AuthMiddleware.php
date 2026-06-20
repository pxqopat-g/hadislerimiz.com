<?php

declare(strict_types=1);

namespace App;

final class AuthMiddleware
{
    private const USER_COLUMNS = 'id, email, role, display_name, first_name, last_name, phone, bio,
        avatar_type, avatar_value, pending_email, email_verified_at, is_active, created_at,
        prayer_country_id, prayer_state_id, prayer_city_id,
        prayer_country_name, prayer_state_name, prayer_city_name,
        email_notify_reengagement, email_notify_weekly_stats, last_active_at';

    public static function authenticate(): array
    {
        $token = JwtHelper::bearerToken();
        if (!$token) {
            Response::error('Oturum gerekli', 401);
        }

        $payload = JwtHelper::decode($token);
        $userId = (int) ($payload['sub'] ?? 0);
        if ($userId <= 0) {
            Response::error('Geçersiz oturum', 401);
        }

        $stmt = Database::connection()->prepare(
            'SELECT ' . self::USER_COLUMNS . ' FROM users WHERE id = ? LIMIT 1'
        );
        $stmt->execute([$userId]);
        $user = $stmt->fetch();

        if (!$user || !(int) $user['is_active']) {
            Response::error('Kullanıcı bulunamadı veya devre dışı', 401);
        }

        return $user;
    }

    public static function requireAdmin(array $user): void
    {
        if (!in_array($user['role'], ['admin', 'super_admin'], true)) {
            Response::error('Yetkisiz erişim', 403);
        }
    }

    public static function requireSuperAdmin(array $user): void
    {
        if ($user['role'] !== 'super_admin') {
            Response::error('Süper admin yetkisi gerekli', 403);
        }
    }

    public static function requireVerifiedEmail(array $user): void
    {
        if (empty($user['email_verified_at'])) {
            Response::error('Bu işlem için e-posta adresinizi doğrulayın', 403);
        }
    }

    public static function publicUser(array $user): array
    {
        $apiUrl = rtrim(Bootstrap::env('API_URL', ''), '/');
        $avatarValue = $user['avatar_value'] ?? null;

        if (($user['avatar_type'] ?? 'preset') === 'upload' && $avatarValue && !str_starts_with($avatarValue, 'http')) {
            $avatarValue = $apiUrl . $avatarValue;
        }

        return [
            'id' => (int) $user['id'],
            'email' => $user['email'],
            'role' => $user['role'],
            'display_name' => $user['display_name'],
            'first_name' => $user['first_name'] ?? null,
            'last_name' => $user['last_name'] ?? null,
            'phone' => $user['phone'] ?? null,
            'bio' => $user['bio'] ?? null,
            'avatar_type' => $user['avatar_type'] ?? 'preset',
            'avatar_value' => $avatarValue,
            'pending_email' => $user['pending_email'] ?? null,
            'email_verified_at' => $user['email_verified_at'],
            'created_at' => $user['created_at'],
            'prayer_country_id' => !empty($user['prayer_country_id']) ? (int) $user['prayer_country_id'] : null,
            'prayer_state_id' => !empty($user['prayer_state_id']) ? (int) $user['prayer_state_id'] : null,
            'prayer_city_id' => !empty($user['prayer_city_id']) ? (int) $user['prayer_city_id'] : null,
            'prayer_country_name' => $user['prayer_country_name'] ?? null,
            'prayer_state_name' => $user['prayer_state_name'] ?? null,
            'prayer_city_name' => $user['prayer_city_name'] ?? null,
            'email_notify_reengagement' => (bool) ($user['email_notify_reengagement'] ?? true),
            'email_notify_weekly_stats' => (bool) ($user['email_notify_weekly_stats'] ?? false),
            'hadith_resume_prompt_enabled' => (bool) ($user['hadith_resume_prompt_enabled'] ?? true),
            'quran_auto_resume_enabled' => (bool) ($user['quran_auto_resume_enabled'] ?? true),
            'last_active_at' => $user['last_active_at'] ?? null,
        ];
    }
}
