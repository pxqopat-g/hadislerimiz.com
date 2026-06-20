<?php

/**
 * Kur'an sure ve ayet verisini api.alquran.cloud üzerinden geri yükler.
 * Kullanım: php api/database/restore_quran.php
 */

declare(strict_types=1);

require dirname(__DIR__) . '/vendor/autoload.php';
require __DIR__ . '/cli_helpers.php';

use App\Bootstrap;
use App\Database;
use App\QuranRestorer;

Bootstrap::loadEnv(dirname(__DIR__) . '/config/.env');

if (!script_is_cli()) {
    script_abort('restore_quran.php yalnızca CLI ile çalıştırılmalıdır.');
}

echo "Kur'an verisi geri yükleniyor (api.alquran.cloud)...\n";
echo "Bu işlem birkaç dakika sürebilir.\n\n";

$result = QuranRestorer::restoreFromApi(Database::connection());

foreach ($result['logs'] as $line) {
    echo $line . PHP_EOL;
}

exit($result['success'] ? 0 : 1);
