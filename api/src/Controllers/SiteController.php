<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Database;
use App\EmailNotificationSettings;
use App\Response;
use PDO;

final class SiteController
{
    /** @var list<string> */
    private const SOCIAL_PLATFORMS = ['x', 'instagram', 'facebook', 'youtube', 'telegram', 'whatsapp'];

    /** @var list<array{platform: string, url: string, enabled: bool}> */
    private const DEFAULT_SOCIAL_LINKS = [
        ['platform' => 'x', 'url' => 'https://x.com/hadislerimizcom', 'enabled' => true],
        ['platform' => 'instagram', 'url' => 'https://www.instagram.com/hadislerimizcom/', 'enabled' => true],
    ];

    public static function footer(): void
    {
        $pdo = Database::connection();
        $categories = self::loadFooterCategories($pdo);
        $sources = self::loadFooterSources($pdo);

        Response::json([
            'categories' => $categories,
            'sources' => $sources,
        ]);
    }

    public static function getFooterSettings(): void
    {
        $pdo = Database::connection();
        Response::json([
            'category_ids' => self::getSettingIds($pdo, 'footer_categories'),
            'source_ids' => self::getSettingIds($pdo, 'footer_sources'),
        ]);
    }

    public static function updateFooterSettings(): void
    {
        $body = json_decode(file_get_contents('php://input') ?: '', true) ?? [];
        $categoryIds = array_map('intval', $body['category_ids'] ?? []);
        $sourceIds = array_map('intval', $body['source_ids'] ?? []);

        $pdo = Database::connection();
        self::saveSetting($pdo, 'footer_categories', $categoryIds);
        self::saveSetting($pdo, 'footer_sources', $sourceIds);

        Response::json(['message' => 'Footer ayarları kaydedildi']);
    }

    public static function getEmailNotificationSettings(): void
    {
        $settings = EmailNotificationSettings::load();
        Response::json([
            'recipient' => $settings['recipient'],
            'events' => $settings['events'],
            'event_labels' => EmailNotificationSettings::EVENT_LABELS,
        ]);
    }

    public static function socialLinks(): void
    {
        $pdo = Database::connection();
        $links = self::loadSocialLinks($pdo);
        $public = [];
        foreach ($links as $link) {
            if (!empty($link['enabled'])) {
                $public[] = [
                    'platform' => $link['platform'],
                    'url' => $link['url'],
                ];
            }
        }

        Response::json(['links' => $public]);
    }

    public static function getSocialLinkSettings(): void
    {
        $pdo = Database::connection();
        Response::json(['links' => self::loadSocialLinks($pdo)]);
    }

    public static function updateSocialLinkSettings(): void
    {
        $body = json_decode(file_get_contents('php://input') ?: '', true) ?? [];
        $rawLinks = is_array($body['links'] ?? null) ? $body['links'] : [];

        $links = [];
        foreach ($rawLinks as $item) {
            if (!is_array($item)) {
                continue;
            }
            $platform = strtolower(trim((string) ($item['platform'] ?? '')));
            $url = trim((string) ($item['url'] ?? ''));
            $enabled = !empty($item['enabled']);

            if ($platform === '' || !in_array($platform, self::SOCIAL_PLATFORMS, true)) {
                Response::error('Geçersiz sosyal medya platformu: ' . $platform);
            }
            if ($url === '' || filter_var($url, FILTER_VALIDATE_URL) === false) {
                Response::error('Geçersiz URL: ' . $url);
            }

            $links[] = [
                'platform' => $platform,
                'url' => $url,
                'enabled' => $enabled,
            ];
        }

        $pdo = Database::connection();
        self::saveSettingJson($pdo, 'social_links', $links);

        Response::json(['message' => 'Sosyal medya ayarları kaydedildi']);
    }

    public static function updateEmailNotificationSettings(): void
    {
        $body = json_decode(file_get_contents('php://input') ?: '', true) ?? [];
        $recipient = is_array($body['recipient'] ?? null) ? $body['recipient'] : [];
        $events = is_array($body['events'] ?? null) ? $body['events'] : [];

        $to = EmailNotificationSettings::parseEmailList($recipient['to'] ?? []);
        if ($to === [] && self::hasEnabledEvent($events)) {
            Response::error('En az bir geçerli To e-posta adresi girin');
        }

        EmailNotificationSettings::save([
            'recipient' => [
                'to' => $to,
                'cc' => EmailNotificationSettings::parseEmailList($recipient['cc'] ?? []),
                'bcc' => EmailNotificationSettings::parseEmailList($recipient['bcc'] ?? []),
            ],
            'events' => $events,
        ]);

        Response::json(['message' => 'E-posta bildirim ayarları kaydedildi']);
    }

    /** @param array<string, mixed> $events */
    private static function hasEnabledEvent(array $events): bool
    {
        foreach (array_keys(EmailNotificationSettings::EVENT_LABELS) as $event) {
            if (!empty($events[$event]['enabled'])) {
                return true;
            }
        }

        return false;
    }

    /** @return list<array{name: string, href: string}> */
    private static function loadFooterCategories(PDO $pdo): array
    {
        $ids = self::getSettingIds($pdo, 'footer_categories');
        if ($ids === []) {
            return [];
        }

        $placeholders = implode(',', array_fill(0, count($ids), '?'));
        $orderField = implode(',', $ids);
        $stmt = $pdo->prepare(
            "SELECT id, name, slug FROM hadith_categories WHERE id IN ($placeholders)
             ORDER BY FIELD(id, $orderField)"
        );
        $stmt->execute($ids);

        $items = [];
        foreach ($stmt->fetchAll() as $row) {
            $items[] = [
                'name' => $row['name'],
                'href' => '/hadisler/kategori/' . $row['slug'],
            ];
        }

        return $items;
    }

    /** @return list<array{name: string, href: string}> */
    private static function loadFooterSources(PDO $pdo): array
    {
        $ids = self::getSettingIds($pdo, 'footer_sources');
        if ($ids === []) {
            return [];
        }

        $placeholders = implode(',', array_fill(0, count($ids), '?'));
        $orderField = implode(',', $ids);
        $stmt = $pdo->prepare(
            "SELECT id, name, slug FROM hadith_tags WHERE id IN ($placeholders) AND type = 'collection'
             ORDER BY FIELD(id, $orderField)"
        );
        $stmt->execute($ids);

        $items = [];
        foreach ($stmt->fetchAll() as $row) {
            $items[] = [
                'name' => $row['name'],
                'href' => '/kaynaklar/' . $row['slug'],
            ];
        }

        return $items;
    }

    /** @return list<int> */
    private static function getSettingIds(PDO $pdo, string $key): array
    {
        if (!self::settingsTableExists($pdo)) {
            return [];
        }

        try {
            $stmt = $pdo->prepare('SELECT setting_value FROM site_settings WHERE setting_key = ? LIMIT 1');
            $stmt->execute([$key]);
            $row = $stmt->fetch();
            if (!$row) {
                return [];
            }

            $decoded = json_decode($row['setting_value'], true);
            if (!is_array($decoded)) {
                return [];
            }

            return array_values(array_filter(array_map('intval', $decoded), fn ($id) => $id > 0));
        } catch (\PDOException) {
            return [];
        }
    }

    private static function saveSetting(PDO $pdo, string $key, array $ids): void
    {
        self::saveSettingJson($pdo, $key, array_values($ids));
    }

    private static function saveSettingJson(PDO $pdo, string $key, array $value): void
    {
        if (!self::settingsTableExists($pdo)) {
            Response::error('site_settings tablosu bulunamadı. Migration 005 çalıştırılmalı.', 503);
        }

        $stmt = $pdo->prepare(
            'INSERT INTO site_settings (setting_key, setting_value) VALUES (?, ?)
             ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)'
        );
        $stmt->execute([$key, json_encode($value)]);
    }

    /** @return list<array{platform: string, url: string, enabled: bool}> */
    private static function loadSocialLinks(PDO $pdo): array
    {
        $links = self::getSettingJson($pdo, 'social_links');
        if ($links === []) {
            return self::DEFAULT_SOCIAL_LINKS;
        }

        $normalized = [];
        foreach ($links as $item) {
            if (!is_array($item)) {
                continue;
            }
            $platform = strtolower(trim((string) ($item['platform'] ?? '')));
            $url = trim((string) ($item['url'] ?? ''));
            if ($platform === '' || $url === '') {
                continue;
            }
            $normalized[] = [
                'platform' => $platform,
                'url' => $url,
                'enabled' => !empty($item['enabled']),
            ];
        }

        return $normalized !== [] ? $normalized : self::DEFAULT_SOCIAL_LINKS;
    }

    /** @return list<mixed> */
    private static function getSettingJson(PDO $pdo, string $key): array
    {
        if (!self::settingsTableExists($pdo)) {
            return [];
        }

        try {
            $stmt = $pdo->prepare('SELECT setting_value FROM site_settings WHERE setting_key = ? LIMIT 1');
            $stmt->execute([$key]);
            $row = $stmt->fetch();
            if (!$row) {
                return [];
            }

            $decoded = json_decode($row['setting_value'], true);
            return is_array($decoded) ? $decoded : [];
        } catch (\PDOException) {
            return [];
        }
    }

    private static function settingsTableExists(PDO $pdo): bool
    {
        static $exists = null;
        if ($exists !== null) {
            return $exists;
        }

        try {
            $stmt = $pdo->query("SHOW TABLES LIKE 'site_settings'");
            $exists = (bool) $stmt->fetch();
        } catch (\PDOException) {
            $exists = false;
        }

        return $exists;
    }
}
