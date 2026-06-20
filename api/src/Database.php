<?php

declare(strict_types=1);

namespace App;

use PDO;
use PDOException;

final class Database
{
    private static ?PDO $pdo = null;

    public static function connection(): PDO
    {
        if (self::$pdo instanceof PDO) {
            return self::$pdo;
        }

        $host = Bootstrap::env('DB_HOST', 'localhost');
        $port = Bootstrap::env('DB_PORT', '3306');
        $name = Bootstrap::env('DB_NAME', 'hadislerimiz');
        $user = Bootstrap::env('DB_USER', 'root');
        $pass = Bootstrap::env('DB_PASS', '');

        $dsn = "mysql:host=$host;port=$port;dbname=$name;charset=utf8mb4";

        try {
            self::$pdo = new PDO($dsn, $user, $pass, [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
            ]);
        } catch (PDOException $e) {
            Response::error('Veritabanı bağlantı hatası', 500);
        }

        return self::$pdo;
    }
}
