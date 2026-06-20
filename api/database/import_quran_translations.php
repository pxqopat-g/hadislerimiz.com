<?php

/**
 * Tanzil staging tablolarından normalize Kur'an verisine import.
 * Önkoşul: 007_quran_translations.sql migration çalışmış olmalı.
 *
 * Kullanım: php api/database/import_quran_translations.php
 */

declare(strict_types=1);

require dirname(__DIR__) . '/vendor/autoload.php';
require __DIR__ . '/cli_helpers.php';

use App\Bootstrap;
use App\Database;
use App\QuranImporter;

Bootstrap::loadEnv(dirname(__DIR__) . '/config/.env');

if (!script_is_cli()) {
    script_abort('import_quran_translations.php yalnızca CLI ile çalıştırılmalıdır.');
}

$result = QuranImporter::run(Database::connection());

foreach ($result['logs'] as $line) {
    echo $line . PHP_EOL;
}

if (!$result['success']) {
    exit(1);
}
