<?php

declare(strict_types=1);

namespace App\Controllers;

use App\MaintenanceService;
use App\Response;

final class MaintenanceController
{
    public static function status(): void
    {
        $service = new MaintenanceService();
        Response::json($service->getStatus());
    }

    public static function run(): void
    {
        $body = json_decode((string) file_get_contents('php://input'), true);
        if (! is_array($body)) {
            Response::error('Geçersiz istek gövdesi.', 400);
        }

        $taskId = trim((string) ($body['task'] ?? ''));
        if ($taskId === '') {
            Response::error('task alanı zorunludur.', 400);
        }

        $options = is_array($body['options'] ?? null) ? $body['options'] : [];
        $service = new MaintenanceService();
        $result = $service->run($taskId, $options);

        if (! $result['success']) {
            Response::json($result, 400);
        }

        Response::json(array_merge($result, [
            'status' => $service->getStatus(),
        ]));
    }
}
