<?php

/**
 * İlk super admin kullanıcısı oluşturur.
 *
 * CLI:
 *   php api/database/create_admin.php admin@hadislerimiz.com Sifre123!
 *
 * Web (paylaşımlı hosting):
 *   api/config/.env içine SETUP_TOKEN=uzun-rastgele-deger ekleyin, sonra:
 *   POST veya GET: email, password, token
 */

declare(strict_types=1);

require dirname(__DIR__) . '/vendor/autoload.php';
require __DIR__ . '/cli_helpers.php';

use App\Bootstrap;
use App\Database;

Bootstrap::loadEnv(dirname(__DIR__) . '/config/.env');

$email = null;
$password = null;

if (script_is_cli()) {
    $email = $argv[1] ?? null;
    $password = $argv[2] ?? null;
} else {
    $setupToken = Bootstrap::env('SETUP_TOKEN');
    if (!$setupToken) {
        script_abort(
            "Web üzerinden çalıştırmak için api/config/.env dosyasına SETUP_TOKEN ekleyin " .
            "veya SSH ile çalıştırın:\nphp create_admin.php email@example.com Sifre123!"
        );
    }

    $token = $_POST['token'] ?? $_GET['token'] ?? '';
    if (!hash_equals($setupToken, (string) $token)) {
        script_abort('Geçersiz veya eksik SETUP_TOKEN.');
    }

    $email = trim((string) ($_POST['email'] ?? $_GET['email'] ?? ''));
    $password = (string) ($_POST['password'] ?? $_GET['password'] ?? '');
}

if (!$email || !$password) {
    if (!script_is_cli()) {
        script_abort(
            "Eksik parametre. Örnek:\n" .
            "?token=SETUP_TOKEN&email=admin@hadislerimiz.com&password=GucluSifre123!"
        );
    }
    script_abort('Kullanım: php create_admin.php email@example.com Sifre123!');
}

if (strlen($password) < 8) {
    script_abort('Şifre en az 8 karakter olmalıdır.');
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    script_abort('Geçerli bir e-posta adresi girin.');
}

try {
    $pdo = Database::connection();
    $check = $pdo->prepare('SELECT id FROM users WHERE email = ?');
    $check->execute([$email]);

    if ($check->fetch()) {
        $update = $pdo->prepare(
            "UPDATE users SET password_hash = ?, role = 'super_admin', email_verified_at = NOW(), is_active = 1 WHERE email = ?"
        );
        $update->execute([password_hash($password, PASSWORD_BCRYPT), $email]);
        script_success("Mevcut kullanıcı super_admin olarak güncellendi: $email");
    }

    $insert = $pdo->prepare(
        "INSERT INTO users (email, password_hash, role, email_verified_at, is_active) VALUES (?, ?, 'super_admin', NOW(), 1)"
    );
    $insert->execute([$email, password_hash($password, PASSWORD_BCRYPT)]);
    script_success("Super admin oluşturuldu: $email");
} catch (Throwable $e) {
    script_abort('Hata: ' . $e->getMessage());
}
