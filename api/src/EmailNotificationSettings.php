<?php

declare(strict_types=1);

namespace App;

use App\Database;
use PDO;

final class EmailNotificationSettings
{
    public const SETTING_KEY = 'email_notifications';

    /** @var array<string, string> */
    public const EVENT_LABELS = [
        'user_registered' => 'Yeni kullanıcı kaydı',
        'contact_form' => 'İletişim formu',
        'new_comment' => 'Yeni hadis yorumu',
        'account_deleted' => 'Hesap silme',
    ];

    /** @return array{recipient: array{to: list<string>, cc: list<string>, bcc: list<string>}, events: array<string, array{enabled: bool}>} */
    public static function defaults(): array
    {
        $fallback = Bootstrap::env('CONTACT_NOTIFY_EMAIL', Bootstrap::env('SMTP_FROM', 'selam@hadislerimiz.com'));
        $to = self::parseEmailList($fallback);

        $events = [];
        foreach (array_keys(self::EVENT_LABELS) as $event) {
            $events[$event] = ['enabled' => in_array($event, ['user_registered', 'contact_form', 'new_comment'], true)];
        }

        return [
            'recipient' => [
                'to' => $to !== [] ? $to : ['selam@hadislerimiz.com'],
                'cc' => [],
                'bcc' => [],
            ],
            'events' => $events,
        ];
    }

    /** @return array{recipient: array{to: list<string>, cc: list<string>, bcc: list<string>}, events: array<string, array{enabled: bool}>} */
    public static function load(): array
    {
        $defaults = self::defaults();

        if (!self::tableExists()) {
            return $defaults;
        }

        try {
            $stmt = Database::connection()->prepare(
                'SELECT setting_value FROM site_settings WHERE setting_key = ? LIMIT 1'
            );
            $stmt->execute([self::SETTING_KEY]);
            $row = $stmt->fetch(PDO::FETCH_ASSOC);
            if (!$row) {
                return $defaults;
            }

            $decoded = json_decode($row['setting_value'], true);
            if (!is_array($decoded)) {
                return $defaults;
            }

            return self::normalize($decoded, $defaults);
        } catch (\PDOException) {
            return $defaults;
        }
    }

    /** @param array<string, mixed> $input */
    public static function save(array $input): void
    {
        if (!self::tableExists()) {
            Response::error('site_settings tablosu bulunamadı. Migration 005 çalıştırılmalı.', 503);
        }

        $normalized = self::normalize($input, self::defaults());

        $stmt = Database::connection()->prepare(
            'INSERT INTO site_settings (setting_key, setting_value) VALUES (?, ?)
             ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)'
        );
        $stmt->execute([self::SETTING_KEY, json_encode($normalized, JSON_UNESCAPED_UNICODE)]);
    }

    public static function isEnabled(string $event): bool
    {
        $settings = self::load();
        return (bool) ($settings['events'][$event]['enabled'] ?? false);
    }

    /** @return array{to: list<string>, cc: list<string>, bcc: list<string>} */
    public static function recipients(): array
    {
        return self::load()['recipient'];
    }

    /**
     * @param array<string, mixed> $input
     * @param array{recipient: array{to: list<string>, cc: list<string>, bcc: list<string>}, events: array<string, array{enabled: bool}>} $defaults
     * @return array{recipient: array{to: list<string>, cc: list<string>, bcc: list<string>}, events: array<string, array{enabled: bool}>}
     */
    private static function normalize(array $input, array $defaults): array
    {
        $recipient = is_array($input['recipient'] ?? null) ? $input['recipient'] : [];
        $events = is_array($input['events'] ?? null) ? $input['events'] : [];

        $normalizedEvents = [];
        foreach (array_keys(self::EVENT_LABELS) as $event) {
            $eventInput = is_array($events[$event] ?? null) ? $events[$event] : [];
            $normalizedEvents[$event] = [
                'enabled' => (bool) ($eventInput['enabled'] ?? $defaults['events'][$event]['enabled'] ?? false),
            ];
        }

        return [
            'recipient' => [
                'to' => self::parseEmailList($recipient['to'] ?? $defaults['recipient']['to']),
                'cc' => self::parseEmailList($recipient['cc'] ?? []),
                'bcc' => self::parseEmailList($recipient['bcc'] ?? []),
            ],
            'events' => $normalizedEvents,
        ];
    }

    /** @param mixed $value @return list<string> */
    public static function parseEmailList(mixed $value): array
    {
        if (is_string($value)) {
            $parts = preg_split('/[\s,;]+/', $value) ?: [];
        } elseif (is_array($value)) {
            $parts = $value;
        } else {
            return [];
        }

        $emails = [];
        foreach ($parts as $part) {
            $email = strtolower(trim((string) $part));
            if ($email !== '' && filter_var($email, FILTER_VALIDATE_EMAIL)) {
                $emails[] = $email;
            }
        }

        return array_values(array_unique($emails));
    }

    private static function tableExists(): bool
    {
        static $exists = null;
        if ($exists !== null) {
            return $exists;
        }

        try {
            $stmt = Database::connection()->query("SHOW TABLES LIKE 'site_settings'");
            $exists = (bool) $stmt->fetch();
        } catch (\PDOException) {
            $exists = false;
        }

        return $exists;
    }
}
