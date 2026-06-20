<?php

declare(strict_types=1);

namespace App;

use PDO;

/**
 * Kur'an sure/ayet verisini harici API'den veya staging tablolardan geri yükler.
 */
final class QuranRestorer
{
  private const API_BASE = 'https://api.alquran.cloud/v1';

  /** @var array<int, string> */
  private const TURKISH_NAMES = [
    1 => 'Fatiha', 2 => 'Bakara', 3 => 'Al-i İmran', 4 => 'Nisa', 5 => 'Maide',
    6 => 'En\'am', 7 => 'A\'raf', 8 => 'Enfal', 9 => 'Tevbe', 10 => 'Yunus',
    11 => 'Hud', 12 => 'Yusuf', 13 => 'Ra\'d', 14 => 'İbrahim', 15 => 'Hicr',
    16 => 'Nahl', 17 => 'İsrâ', 18 => 'Kehf', 19 => 'Meryem', 20 => 'Tâ-Hâ',
    21 => 'Enbiya', 22 => 'Hac', 23 => 'Mü\'minin', 24 => 'Nur', 25 => 'Furkan',
    26 => 'Şuarâ', 27 => 'Neml', 28 => 'Kasas', 29 => 'Ankebût', 30 => 'Rûm',
    31 => 'Lokman', 32 => 'Secde', 33 => 'Ahzâb', 34 => 'Sebe', 35 => 'Fâtır',
    36 => 'Yâsîn', 37 => 'Sâffât', 38 => 'Sâd', 39 => 'Zümer', 40 => 'Mü\'min',
    41 => 'Fussilet', 42 => 'Şûrâ', 43 => 'Zuhruf', 44 => 'Duhân', 45 => 'Câsiye',
    46 => 'Ahkâf', 47 => 'Muhammed', 48 => 'Fetih', 49 => 'Hucurât', 50 => 'Kâf',
    51 => 'Zâriyât', 52 => 'Tûr', 53 => 'Necm', 54 => 'Kamer', 55 => 'Rahmân',
    56 => 'Vâkıa', 57 => 'Hadîd', 58 => 'Mücâdele', 59 => 'Haşr', 60 => 'Mümtehine',
    61 => 'Saf', 62 => 'Cum\'a', 63 => 'Münâfikûn', 64 => 'Teğâbün', 65 => 'Talâk',
    66 => 'Tahrim', 67 => 'Mülk', 68 => 'Kalem', 69 => 'Hâkka', 70 => 'Meâric',
    71 => 'Nûh', 72 => 'Cin', 73 => 'Müzzemmil', 74 => 'Müddessir', 75 => 'Kıyâmet',
    76 => 'İnsân', 77 => 'Mürselât', 78 => 'Nebe', 79 => 'Nâziât', 80 => 'Abese',
    81 => 'Tekvîr', 82 => 'İnfitâr', 83 => 'Mutaffifîn', 84 => 'İnşikâk', 85 => 'Burûc',
    86 => 'Târık', 87 => 'A\'lâ', 88 => 'Gâşiye', 89 => 'Fecr', 90 => 'Beled',
    91 => 'Şems', 92 => 'Leyl', 93 => 'Duhâ', 94 => 'İnşirâh', 95 => 'Tîn',
    96 => 'Alak', 97 => 'Kadr', 98 => 'Beyyine', 99 => 'Zilzâl', 100 => 'Âdiyât',
    101 => 'Kâria', 102 => 'Tekâsür', 103 => 'Asr', 104 => 'Hümeze', 105 => 'Fîl',
    106 => 'Kureyş', 107 => 'Mâûn', 108 => 'Kevser', 109 => 'Kâfirûn', 110 => 'Nasr',
    111 => 'Tebbet', 112 => 'İhlâs', 113 => 'Felak', 114 => 'Nâs',
  ];

  /** API edition identifier => quran_translations.slug */
  private const EDITION_MAP = [
    'tr.diyanet' => 'tr.diyanet',
    'tr.yazir' => 'tr.yazir',
  ];

  /**
   * @return array{success: bool, logs: string[], summary: array<string, int|string>}
   */
  public static function restoreFromApi(PDO $pdo): array
  {
    $logs = [];

    if (!self::tableExists($pdo, 'quran_translations')) {
      return [
        'success' => false,
        'logs' => ['007_quran_translations.sql migration çalıştırılmamış.'],
        'summary' => [],
      ];
    }

    $list = self::fetchJson(self::API_BASE . '/surah');
    if ($list === null || !isset($list['data']) || !is_array($list['data'])) {
      return [
        'success' => false,
        'logs' => ['Sure listesi API\'den alınamadı.'],
        'summary' => [],
      ];
    }

    $surahUpsert = $pdo->prepare(
      'INSERT INTO surahs (id, name, slug, arabic_name, verse_count) VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE name = VALUES(name), slug = VALUES(slug), arabic_name = VALUES(arabic_name), verse_count = VALUES(verse_count)'
    );

    foreach ($list['data'] as $surah) {
      $id = (int) ($surah['number'] ?? 0);
      if ($id < 1 || $id > 114) {
        continue;
      }
      $arabicName = self::extractArabicSurahName((string) ($surah['name'] ?? ''));
      $surahUpsert->execute([
        $id,
        self::TURKISH_NAMES[$id] ?? (string) ($surah['englishName'] ?? "Sure $id"),
        \App\SurahSlug::forId($id) ?? "sure-$id",
        $arabicName,
        (int) ($surah['numberOfAyahs'] ?? 0),
      ]);
    }

    $logs[] = '114 sure kaydı güncellendi.';

    $translationIds = [];
    foreach (self::EDITION_MAP as $slug) {
      $stmt = $pdo->prepare('SELECT id FROM quran_translations WHERE slug = ? LIMIT 1');
      $stmt->execute([$slug]);
      $translationIds[$slug] = (int) $stmt->fetchColumn();
    }

    $verseUpsert = $pdo->prepare(
      'INSERT INTO verses (surah_id, number, arabic) VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE arabic = VALUES(arabic)'
    );
    $verseIdStmt = $pdo->prepare('SELECT id FROM verses WHERE surah_id = ? AND number = ? LIMIT 1');
    $vtUpsert = $pdo->prepare(
      'INSERT INTO verse_translations (translation_id, verse_id, text) VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE text = VALUES(text)'
    );

    $totalVerses = 0;
    $totalTranslations = 0;

    for ($surahId = 1; $surahId <= 114; $surahId++) {
      $editions = 'quran-uthmani,tr.diyanet,tr.yazir';
      $payload = self::fetchJson(self::API_BASE . "/surah/$surahId/editions/$editions");
      if ($payload === null || !isset($payload['data']) || !is_array($payload['data'])) {
        $logs[] = "Uyarı: Sure $surahId API'den alınamadı, atlandı.";
        usleep(150_000);
        continue;
      }

      $arabicAyahs = null;
      $translationAyahs = [];

      foreach ($payload['data'] as $edition) {
        $identifier = (string) ($edition['edition']['identifier'] ?? '');
        $ayahs = $edition['ayahs'] ?? [];
        if (!is_array($ayahs)) {
          continue;
        }
        if ($identifier === 'quran-uthmani') {
          $arabicAyahs = $ayahs;
        } elseif (isset(self::EDITION_MAP[$identifier])) {
          $translationAyahs[self::EDITION_MAP[$identifier]] = $ayahs;
        }
      }

      if ($arabicAyahs === null) {
        $logs[] = "Uyarı: Sure $surahId Arapça metni bulunamadı.";
        usleep(150_000);
        continue;
      }

      foreach ($arabicAyahs as $ayah) {
        $number = (int) ($ayah['numberInSurah'] ?? 0);
        $text = (string) ($ayah['text'] ?? '');
        if ($number < 1 || $text === '') {
          continue;
        }
        $verseUpsert->execute([$surahId, $number, $text]);
        $verseIdStmt->execute([$surahId, $number]);
        $verseId = (int) $verseIdStmt->fetchColumn();
        if ($verseId === 0) {
          continue;
        }
        $totalVerses++;

        foreach ($translationAyahs as $slug => $ayahList) {
          $translationId = $translationIds[$slug] ?? 0;
          if ($translationId === 0) {
            continue;
          }
          foreach ($ayahList as $transAyah) {
            if ((int) ($transAyah['numberInSurah'] ?? 0) !== $number) {
              continue;
            }
            $transText = (string) ($transAyah['text'] ?? '');
            if ($transText === '') {
              break;
            }
            $vtUpsert->execute([$translationId, $verseId, $transText]);
            $totalTranslations++;
            break;
          }
        }
      }

      if ($surahId % 10 === 0) {
        $logs[] = "Sure $surahId / 114 işlendi...";
      }

      usleep(150_000);
    }

    $surahCount = (int) $pdo->query('SELECT COUNT(*) FROM surahs')->fetchColumn();
    $verseCount = (int) $pdo->query('SELECT COUNT(*) FROM verses')->fetchColumn();
    $vtCount = (int) $pdo->query('SELECT COUNT(*) FROM verse_translations')->fetchColumn();

    $logs[] = '';
    $logs[] = "Tamamlandı: $surahCount sure, $verseCount ayet, $vtCount meal satırı.";

    return [
      'success' => $surahCount >= 114 && $verseCount >= 6000,
      'logs' => $logs,
      'summary' => [
        'surah_count' => $surahCount,
        'verse_count' => $verseCount,
        'verse_translation_count' => $vtCount,
      ],
    ];
  }

  /**
   * Önce staging varsa QuranImporter, yoksa API restore dener.
   *
   * @return array{success: bool, logs: string[], summary: array<string, int|string>}
   */
  public static function restore(PDO $pdo): array
  {
    $status = QuranImporter::getStatus($pdo);

    if ($status['can_import']) {
      $result = QuranImporter::run($pdo);
      if ($result['success']) {
        return $result;
      }
      $result['logs'][] = '';
      $result['logs'][] = 'Staging import başarısız; API restore deneniyor...';
    }

    if ($status['surah_count'] < 114) {
      $apiResult = self::restoreFromApi($pdo);
      return $apiResult;
    }

    if ($status['verse_count'] < 6000) {
      return self::restoreFromApi($pdo);
    }

    return [
      'success' => true,
      'logs' => ['Kur\'an verisi zaten tam görünüyor (' . $status['surah_count'] . ' sure, ' . $status['verse_count'] . ' ayet).'],
      'summary' => [
        'surah_count' => $status['surah_count'],
        'verse_count' => $status['verse_count'],
        'verse_translation_count' => $status['verse_translation_count'],
      ],
    ];
  }

  private static function extractArabicSurahName(string $name): string
  {
    $name = preg_replace('/^\x{FEFF}/u', '', $name) ?? $name;
    $name = preg_replace('/^سُورَةُ\s+/u', '', $name) ?? $name;
    return trim($name);
  }

  /** @return array<string, mixed>|null */
  private static function fetchJson(string $url): ?array
  {
    $context = stream_context_create([
      'http' => [
        'timeout' => 60,
        'header' => "User-Agent: Hadislerimiz-QuranRestore/1.0\r\n",
      ],
      'ssl' => [
        'verify_peer' => true,
        'verify_peer_name' => true,
      ],
    ]);

    $raw = @file_get_contents($url, false, $context);
    if ($raw === false) {
      return null;
    }

    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : null;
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
