<?php

declare(strict_types=1);

namespace App;

final class DiyanetClient
{
    private string $baseUrl;

    public function __construct()
    {
        $url = Bootstrap::env('DIYANET_API_URL', 'https://awqatsalah.diyanet.gov.tr/');
        $this->baseUrl = rtrim($url, '/') . '/';
    }

    public function get(string $path): ?array
    {
        return $this->request('GET', $path);
    }

    public function post(string $path, ?array $body = null): ?array
    {
        return $this->request('POST', $path, $body);
    }

    private function request(string $method, string $path, ?array $body = null): ?array
    {
        $token = $this->getAccessToken();
        $url = $this->baseUrl . ltrim($path, '/');

        $ch = curl_init($url);
        $headers = [
            'Accept: application/json',
            'Authorization: Bearer ' . $token,
        ];

        if ($method === 'POST' && $body !== null) {
            $headers[] = 'Content-Type: application/json';
            curl_setopt($ch, CURLOPT_POST, true);
            curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($body));
        } else {
            curl_setopt($ch, CURLOPT_HTTPGET, true);
        }

        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_HTTPHEADER => $headers,
            CURLOPT_TIMEOUT => 30,
        ]);

        $response = curl_exec($ch);
        $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);

        if ($response === false || $status < 200 || $status >= 300) {
            error_log("Diyanet API error: $method $path HTTP $status");
            return null;
        }

        $decoded = json_decode($response, true);
        if (!is_array($decoded)) {
            return null;
        }

        if (array_key_exists('data', $decoded)) {
            $data = $decoded['data'];
            return is_array($data) ? $data : ['value' => $data];
        }

        return $decoded;
    }

    private function getAccessToken(): string
    {
        $pdo = Database::connection();
        $stmt = $pdo->query('SELECT access_token, refresh_token, expires_at FROM diyanet_tokens WHERE id = 1 LIMIT 1');
        $row = $stmt ? $stmt->fetch() : false;

        if ($row && strtotime($row['expires_at']) > time() + 60) {
            return $row['access_token'];
        }

        if ($row && !empty($row['refresh_token'])) {
            $refreshed = $this->refreshToken($row['refresh_token']);
            if ($refreshed) {
                return $refreshed;
            }
        }

        return $this->login();
    }

    private function login(): string
    {
        $email = Bootstrap::env('DIYANET_EMAIL');
        $password = Bootstrap::env('DIYANET_PASSWORD');

        if (!$email || !$password) {
            throw new \RuntimeException('Diyanet API kimlik bilgileri yapılandırılmamış');
        }

        $ch = curl_init($this->baseUrl . 'Auth/Login');
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_POST => true,
            CURLOPT_HTTPHEADER => ['Content-Type: application/json', 'Accept: application/json'],
            CURLOPT_POSTFIELDS => json_encode(['email' => $email, 'password' => $password]),
            CURLOPT_TIMEOUT => 30,
        ]);

        $response = curl_exec($ch);
        $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);

        if ($response === false || $status < 200 || $status >= 300) {
            throw new \RuntimeException('Diyanet API girişi başarısız');
        }

        $decoded = json_decode($response, true);
        $data = $decoded['data'] ?? null;

        if (!is_array($data) || empty($data['accessToken'])) {
            throw new \RuntimeException('Diyanet API token alınamadı');
        }

        $this->storeToken($data);
        return $data['accessToken'];
    }

    private function refreshToken(string $refreshToken): ?string
    {
        $ch = curl_init($this->baseUrl . 'Auth/RefreshToken/' . urlencode($refreshToken));
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_HTTPHEADER => ['Accept: application/json'],
            CURLOPT_TIMEOUT => 30,
        ]);

        $response = curl_exec($ch);
        $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);

        if ($response === false || $status < 200 || $status >= 300) {
            return null;
        }

        $decoded = json_decode($response, true);
        $data = $decoded['data'] ?? null;

        if (!is_array($data) || empty($data['accessToken'])) {
            return null;
        }

        $this->storeToken($data);
        return $data['accessToken'];
    }

    /** @param array<string, mixed> $data */
    private function storeToken(array $data): void
    {
        $lifetime = (int) Bootstrap::env('DIYANET_TOKEN_LIFETIME_MINUTES', '45');
        $expiresAt = (new \DateTimeImmutable())->modify("+{$lifetime} minutes")->format('Y-m-d H:i:s');

        $stmt = Database::connection()->prepare(
            'INSERT INTO diyanet_tokens (id, access_token, refresh_token, expires_at)
             VALUES (1, ?, ?, ?)
             ON DUPLICATE KEY UPDATE access_token = VALUES(access_token),
             refresh_token = VALUES(refresh_token), expires_at = VALUES(expires_at)'
        );
        $stmt->execute([
            $data['accessToken'],
            $data['refreshToken'] ?? null,
            $expiresAt,
        ]);
    }
}
