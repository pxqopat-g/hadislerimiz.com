<?php

declare(strict_types=1);

namespace App;

use Firebase\JWT\JWT;
use Firebase\JWT\Key;

final class JwtHelper
{
    public static function encode(array $payload): string
    {
        $secret = Bootstrap::env('JWT_SECRET');
        if (!$secret) {
            Response::error('JWT yapılandırması eksik', 500);
        }

        $expiry = (int) Bootstrap::env('JWT_EXPIRY', '86400');
        $payload['iat'] = time();
        $payload['exp'] = time() + $expiry;

        return JWT::encode($payload, $secret, 'HS256');
    }

    public static function decode(string $token): array
    {
        $secret = Bootstrap::env('JWT_SECRET');
        if (!$secret) {
            Response::error('JWT yapılandırması eksik', 500);
        }

        try {
            $decoded = JWT::decode($token, new Key($secret, 'HS256'));
            return (array) $decoded;
        } catch (\Throwable) {
            Response::error('Geçersiz veya süresi dolmuş oturum', 401);
        }
    }

    public static function bearerToken(): ?string
    {
        $header = $_SERVER['HTTP_AUTHORIZATION']
            ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION']
            ?? '';

        if ($header === '' && function_exists('apache_request_headers')) {
            $headers = apache_request_headers();
            $header = $headers['Authorization'] ?? $headers['authorization'] ?? '';
        }

        if (preg_match('/Bearer\s+(\S+)/i', $header, $matches)) {
            return $matches[1];
        }
        return null;
    }
}
