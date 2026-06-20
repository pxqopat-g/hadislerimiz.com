<?php

declare(strict_types=1);

namespace App;

final class Response
{
    public static function json(mixed $data, int $status = 200): never
    {
        http_response_code($status);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        exit;
    }

    public static function error(string $message, int $status = 400, ?array $details = null): never
    {
        $payload = ['error' => $message];
        if ($details !== null) {
            $payload['details'] = $details;
        }
        self::json($payload, $status);
    }

    /** @param array<string, string> $extraHeaders */
    public static function raw(string $body, string $contentType, array $extraHeaders = [], int $status = 200): never
    {
        http_response_code($status);
        header('Content-Type: ' . $contentType);
        foreach ($extraHeaders as $name => $value) {
            header("$name: $value");
        }
        echo $body;
        exit;
    }

    public static function cors(): void
    {
        $configured = Bootstrap::env(
            'CORS_ORIGIN',
            'https://www.hadislerimiz.com,https://hadislerimiz.com'
        );
        $allowedOrigins = array_values(array_filter(array_map('trim', explode(',', $configured))));

        $requestOrigin = $_SERVER['HTTP_ORIGIN'] ?? '';
        if ($requestOrigin !== '' && in_array($requestOrigin, $allowedOrigins, true)) {
            header("Access-Control-Allow-Origin: $requestOrigin");
            header('Vary: Origin');
        } elseif ($allowedOrigins !== []) {
            header('Access-Control-Allow-Origin: ' . $allowedOrigins[0]);
        }

        header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
        header('Access-Control-Allow-Headers: Authorization, Content-Type');
        header('Access-Control-Max-Age: 86400');

        if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
            http_response_code(204);
            exit;
        }
    }
}
