<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Database;
use App\Response;

final class LogController
{
    public static function submit(): void
    {
        $body = json_decode(file_get_contents('php://input') ?: '', true) ?? [];

        $stmt = Database::connection()->prepare(
            'INSERT INTO system_logs (error_message, error_stack, url, user_agent, metadata)
             VALUES (?, ?, ?, ?, ?)'
        );
        $stmt->execute([
            $body['error_message'] ?? 'Unknown error',
            $body['error_stack'] ?? null,
            $body['url'] ?? null,
            $_SERVER['HTTP_USER_AGENT'] ?? null,
            isset($body['metadata']) ? json_encode($body['metadata']) : null,
        ]);

        Response::json(['message' => 'Log kaydedildi'], 201);
    }
}
