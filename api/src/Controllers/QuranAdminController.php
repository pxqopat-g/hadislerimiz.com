<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Database;
use App\QuranImporter;
use App\QuranRestorer;
use App\Response;

final class QuranAdminController
{
    public static function importStatus(): void
    {
        Response::json(QuranImporter::getStatus(Database::connection()));
    }

    public static function runImport(): void
    {
        $result = QuranImporter::run(Database::connection());

        if (!$result['success']) {
            Response::json([
                'success' => false,
                'logs' => $result['logs'],
                'summary' => $result['summary'],
            ], 400);
        }

        Response::json([
            'success' => true,
            'logs' => $result['logs'],
            'summary' => $result['summary'],
            'status' => QuranImporter::getStatus(Database::connection()),
        ]);
    }

    public static function restore(): void
    {
        $result = QuranRestorer::restoreFromApi(Database::connection());

        if (!$result['success']) {
            Response::json([
                'success' => false,
                'logs' => $result['logs'],
                'summary' => $result['summary'],
            ], 400);
        }

        Response::json([
            'success' => true,
            'logs' => $result['logs'],
            'summary' => $result['summary'],
            'status' => QuranImporter::getStatus(Database::connection()),
        ]);
    }
}
