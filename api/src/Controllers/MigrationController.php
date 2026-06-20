<?php

declare(strict_types=1);

namespace App\Controllers;

use App\AuthMiddleware;
use App\MigrationService;
use App\Response;

final class MigrationController
{
    public static function index(): void
    {
        $service = new MigrationService();
        Response::json([
            'migrations' => $service->listMigrations(),
            'migrations_dir' => 'api/database/migrations',
        ]);
    }

    public static function run(array $params, array $user): void
    {
        AuthMiddleware::requireSuperAdmin($user);

        $body = json_decode((string) file_get_contents('php://input'), true);
        if (! is_array($body)) {
            Response::error('Geçersiz istek gövdesi.', 400);
        }

        $filename = trim((string) ($body['filename'] ?? ''));
        if ($filename === '') {
            Response::error('filename alanı zorunludur.', 400);
        }

        try {
            $service = new MigrationService();
            $result = $service->run($filename, (int) $user['id']);
        } catch (\InvalidArgumentException $e) {
            Response::error($e->getMessage(), 400);
        }

        Response::json(array_merge($result, [
            'migrations' => (new MigrationService())->listMigrations(),
        ]), $result['success'] ? 200 : 400);
    }
}
