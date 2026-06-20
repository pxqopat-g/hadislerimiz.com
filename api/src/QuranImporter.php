<?php

declare(strict_types=1);

namespace App;

use PDO;

final class QuranImporter
{
    /** @var array<string, string> */
    private const TRANSLATION_MAP = [
        'tr.diyanet' => 'tr_diyanet',
        'tr.yazir' => 'tr_yazir',
    ];

    public static function getStatus(PDO $pdo): array
    {
        $surahCount = (int) $pdo->query('SELECT COUNT(*) FROM surahs')->fetchColumn();
        $verseCount = self::tableExists($pdo, 'verses')
            ? (int) $pdo->query('SELECT COUNT(*) FROM verses')->fetchColumn()
            : 0;

        $hasTranslationsSchema = self::tableExists($pdo, 'quran_translations')
            && self::tableExists($pdo, 'verse_translations');

        $translationCount = $hasTranslationsSchema
            ? (int) $pdo->query('SELECT COUNT(*) FROM quran_translations')->fetchColumn()
            : 0;

        $verseTranslationCount = $hasTranslationsSchema
            ? (int) $pdo->query('SELECT COUNT(*) FROM verse_translations')->fetchColumn()
            : 0;

        $staging = [];
        foreach (['quran_text', 'tr_diyanet', 'tr_yazir'] as $table) {
            $staging[$table] = [
                'exists' => self::tableExists($pdo, $table),
                'rows' => self::tableExists($pdo, $table)
                    ? (int) $pdo->query("SELECT COUNT(*) FROM `$table`")->fetchColumn()
                    : 0,
            ];
        }

        $ready = $hasTranslationsSchema && $surahCount >= 114;
        $hasStaging = $staging['quran_text']['exists'] || $staging['tr_diyanet']['exists'] || $staging['tr_yazir']['exists'];

        return [
            'surah_count' => $surahCount,
            'verse_count' => $verseCount,
            'translation_count' => $translationCount,
            'verse_translation_count' => $verseTranslationCount,
            'has_translations_schema' => $hasTranslationsSchema,
            'staging' => $staging,
            'ready' => $ready,
            'can_import' => $ready && $hasStaging,
        ];
    }

    /**
     * @return array{success: bool, logs: string[], summary: array<string, int|string>}
     */
    public static function run(PDO $pdo): array
    {
        $logs = [];
        $status = self::getStatus($pdo);

        if (!$status['has_translations_schema']) {
            return [
                'success' => false,
                'logs' => ['007_quran_translations.sql migration çalıştırılmamış.'],
                'summary' => [],
            ];
        }

        if ($status['surah_count'] < 114) {
            return [
                'success' => false,
                'logs' => ["surahs tablosunda {$status['surah_count']} kayıt var; 114 sure gerekli."],
                'summary' => [],
            ];
        }

        if (!$status['can_import']) {
            return [
                'success' => false,
                'logs' => ['Staging tablo bulunamadı (quran_text, tr_diyanet veya tr_yazir).'],
                'summary' => [],
            ];
        }

        // --- Arapça ---
        if ($status['staging']['quran_text']['exists']) {
            $rows = $pdo->query('SELECT sura, aya, text FROM quran_text ORDER BY sura, aya')->fetchAll(PDO::FETCH_ASSOC);
            $upsert = $pdo->prepare(
                'INSERT INTO verses (surah_id, number, arabic) VALUES (?, ?, ?)
                 ON DUPLICATE KEY UPDATE arabic = VALUES(arabic)'
            );
            foreach ($rows as $row) {
                $upsert->execute([(int) $row['sura'], (int) $row['aya'], $row['text']]);
            }
            $logs[] = 'Arapça: ' . count($rows) . ' ayet verses tablosuna yazıldı.';
        } else {
            $logs[] = 'Uyarı: quran_text tablosu yok, Arapça import atlandı.';
        }

        $verseIdStmt = $pdo->prepare('SELECT id FROM verses WHERE surah_id = ? AND number = ? LIMIT 1');
        $vtUpsert = $pdo->prepare(
            'INSERT INTO verse_translations (translation_id, verse_id, text) VALUES (?, ?, ?)
             ON DUPLICATE KEY UPDATE text = VALUES(text)'
        );

        foreach (self::TRANSLATION_MAP as $slug => $stagingTable) {
            $tStmt = $pdo->prepare('SELECT id FROM quran_translations WHERE slug = ? LIMIT 1');
            $tStmt->execute([$slug]);
            $translationId = (int) $tStmt->fetchColumn();
            if ($translationId === 0) {
                $logs[] = "Atlanıyor: $slug quran_translations'da yok.";
                continue;
            }

            if (!self::tableExists($pdo, $stagingTable)) {
                $logs[] = "Atlanıyor: $stagingTable staging tablosu yok.";
                continue;
            }

            $rows = $pdo->query("SELECT sura, aya, text FROM `$stagingTable` ORDER BY sura, aya")->fetchAll(PDO::FETCH_ASSOC);
            $imported = 0;
            $skipped = 0;

            foreach ($rows as $row) {
                $verseIdStmt->execute([(int) $row['sura'], (int) $row['aya']]);
                $verseId = (int) $verseIdStmt->fetchColumn();
                if ($verseId === 0) {
                    $skipped++;
                    continue;
                }
                $vtUpsert->execute([$translationId, $verseId, $row['text']]);
                $imported++;
            }

            $line = "$slug ($stagingTable): $imported meal satırı import edildi";
            if ($skipped > 0) {
                $line .= " ($skipped ayet verses'te bulunamadı)";
            }
            $logs[] = $line;
        }

        $verseTotal = (int) $pdo->query('SELECT COUNT(*) FROM verses')->fetchColumn();
        $transCount = (int) $pdo->query('SELECT COUNT(*) FROM quran_translations')->fetchColumn();
        $vtTotal = (int) $pdo->query('SELECT COUNT(*) FROM verse_translations')->fetchColumn();

        $logs[] = '';
        $logs[] = "Özet: $verseTotal ayet, $transCount meal, $vtTotal meal satırı.";
        $logs[] = 'Import tamamlandı.';

        return [
            'success' => true,
            'logs' => $logs,
            'summary' => [
                'verse_count' => $verseTotal,
                'translation_count' => $transCount,
                'verse_translation_count' => $vtTotal,
            ],
        ];
    }

    private static function tableExists(PDO $pdo, string $table): bool
    {
        $stmt = $pdo->prepare(
            'SELECT 1 FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = ? LIMIT 1'
        );
        $stmt->execute([$table]);
        return (bool) $stmt->fetchColumn();
    }
}
