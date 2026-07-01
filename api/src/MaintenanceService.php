<?php

declare(strict_types=1);

namespace App;

/**
 * API/database bakım işlemlerini yönetir.
 */
final class MaintenanceService
{
    private const ROBOTS_TXT = <<<'TXT'
User-agent: *
Allow: /

Disallow: /admin
Disallow: /giris
Disallow: /favorilerim
Disallow: /gecmisim
Disallow: /sifremi-unuttum
Disallow: /sifre-sifirla
Disallow: /dogrula
Disallow: /eposta-degistir
Disallow: /arama

Sitemap: https://www.hadislerimiz.com/sitemap.xml
TXT;

    private readonly string $exportDir;
    private readonly string $httpdocsDir;
    private readonly string $databaseDir;

    public function __construct(?string $projectRoot = null)
    {
        $root = $projectRoot ?? dirname(__DIR__, 2);
        $this->exportDir = $root . '/api/database/exports';
        $this->httpdocsDir = $root . '/httpdocs';
        $this->databaseDir = $root . '/api/database';
    }

    /**
     * @return array{environment: array<string, mixed>, tasks: list<array<string, mixed>>}
     */
    public function getStatus(): array
    {
        $ks = KsPathResolver::resolve();

        $environment = [
            'export_dir_exists' => is_dir($this->exportDir),
            'httpdocs_exists' => is_dir($this->httpdocsDir),
            'ks_txt_path' => $ks['path'],
            'ks_txt_exists' => $ks['exists'],
            'hadith_export_count' => $this->countJsonRows('hadiths.json'),
            'tag_export_count' => $this->countJsonRows('hadith_tags.json'),
        ];

        try {
            $environment['empty_tags_preview'] = (new EmptyTagCleaner(Database::connection()))->countCandidates();
        } catch (\Throwable) {
            $environment['empty_tags_preview'] = null;
        }

        return [
            'environment' => $environment,
            'tasks' => $this->taskDefinitions($ks),
        ];
    }

    /**
     * @param array<string, mixed> $options
     * @return array{success: bool, logs: list<string>, summary: array<string, mixed>}
     */
    public function run(string $taskId, array $options = []): array
    {
        $logs = [];

        try {
            $summary = match ($taskId) {
                'generate-sitemap' => $this->runGenerateSitemap($logs),
                'rebuild-narrator-links' => $this->runRebuildNarratorLinks($logs),
                'fix-narrator-honorifics' => $this->runFixNarratorHonorifics($logs),
                'cleanup-empty-tags' => $this->runCleanupEmptyTags($options, $logs),
                'sync-from-ks' => $this->runSyncFromKs($options, $logs),
                default => throw new \InvalidArgumentException("Bilinmeyen bakım işlemi: $taskId"),
            };

            return ['success' => true, 'logs' => $logs, 'summary' => $summary];
        } catch (\Throwable $e) {
            $logs[] = 'HATA: ' . $e->getMessage();

            return ['success' => false, 'logs' => $logs, 'summary' => []];
        }
    }

    /**
     * @param list<string> $logs
     * @return array<string, int>
     */
    private function runGenerateSitemap(array &$logs): array
    {
        if (! is_dir($this->exportDir)) {
            throw new \RuntimeException('exports/ klasörü bulunamadı.');
        }
        if (! is_dir($this->httpdocsDir)) {
            throw new \RuntimeException('httpdocs/ klasörü bulunamadı.');
        }

        $pdo = null;
        try {
            $pdo = Database::connection();
        } catch (\Throwable) {
            $pdo = null;
        }

        $generator = new SitemapGenerator($this->exportDir, $pdo);
        $stats = $generator->generate($this->httpdocsDir);
        file_put_contents($this->httpdocsDir . '/robots.txt', self::ROBOTS_TXT . "\n");

        $logs[] = "Yazıldı: {$this->httpdocsDir}";
        $logs[] = 'Statik sayfa: ' . $stats['static'];
        $logs[] = 'Hadis: ' . $stats['hadiths'];
        $logs[] = 'Kategori: ' . $stats['categories'];
        $logs[] = 'Kaynak/nakleden: ' . $stats['tags'];
        $logs[] = 'Toplam URL: ' . $stats['total'];

        return $stats;
    }

    /**
     * @param list<string> $logs
     * @return array<string, int>
     */
    private function runRebuildNarratorLinks(array &$logs): array
    {
        $pdo = Database::connection();
        $rebuilder = new NarratorTagLinkRebuilder($pdo, $this->exportDir);
        $result = $rebuilder->rebuildFromDatabase();

        $logs[] = "Nakleden linkleri: {$result['matched']} hadis eşleşti, {$result['unmatched']} eşleşmedi.";
        $logs[] = 'Toplam tag link: ' . $result['total_links'];
        if ($result['removed_empty_collections'] > 0) {
            $logs[] = 'Silinen boş koleksiyon: ' . $result['removed_empty_collections'];
        }
        $logs[] = 'MySQL ve export dosyaları güncellendi.';

        return $result;
    }

    /**
     * @param list<string> $logs
     * @return array<string, mixed>
     */
    private function runFixNarratorHonorifics(array &$logs): array
    {
        $pdo = Database::connection();
        $fixer = new NarratorHonorificFixer();
        $report = $fixer->applyFromDatabase($pdo, $this->exportDir, true);

        $logs[] = 'Güncellenen nakleden: ' . $report['updated_narrators'];
        $logs[] = 'Güncellenen tag: ' . $report['updated_tags'];
        $logs[] = 'Temizlenen (null): ' . $report['cleared'];
        $logs[] = '(r.a.): ' . $report['assigned_ra'] . ', (r.anha): ' . $report['assigned_ranha'];

        foreach ($report['samples'] as $sample) {
            $logs[] = sprintf(
                '  #%d %s: %s → %s',
                $sample['id'],
                $sample['name'],
                $sample['old'] ?? 'null',
                $sample['new'] ?? 'null'
            );
        }

        return $report;
    }

    /**
     * @param array<string, mixed> $options
     * @param list<string> $logs
     * @return array<string, mixed>
     */
    private function runCleanupEmptyTags(array $options, array &$logs): array
    {
        $dryRun = ! empty($options['dry_run']);
        $pdo = Database::connection();
        $cleaner = new EmptyTagCleaner($pdo, $this->exportDir);
        $candidates = $cleaner->findCandidates();
        $result = $cleaner->run(['dry_run' => $dryRun]);

        $logs[] = 'Boş nakleden: ' . count($candidates['narrators']);
        $logs[] = 'Boş kitap/bölüm: ' . count($candidates['books']);
        $logs[] = 'Boş koleksiyon: ' . count($candidates['collections']);

        foreach (['narrators' => 'Nakleden', 'books' => 'Kitap', 'collections' => 'Koleksiyon'] as $key => $label) {
            foreach (array_slice($candidates[$key], 0, 20) as $row) {
                $logs[] = sprintf('  [%s] #%d %s (%s)', $label, $row['id'], $row['name'], $row['slug']);
            }
            $remaining = count($candidates[$key]) - 20;
            if ($remaining > 0) {
                $logs[] = "  ... ve {$remaining} kayıt daha";
            }
        }

        if ($dryRun) {
            $logs[] = 'Önizleme modu — silme yapılmadı.';
        } else {
            $logs[] = 'Silinen nakleden: ' . $result['deleted_narrators'];
            $logs[] = 'Silinen kitap: ' . $result['deleted_books'];
            $logs[] = 'Silinen koleksiyon: ' . $result['deleted_collections'];
            if (is_dir($this->exportDir)) {
                $logs[] = 'exports/hadith_tags.json güncellendi.';
            }
        }

        return $result;
    }

    /**
     * @param array<string, mixed> $options
     * @param list<string> $logs
     * @return array<string, mixed>
     */
    private function runSyncFromKs(array $options, array &$logs): array
    {
        if (! is_dir($this->exportDir)) {
            throw new \RuntimeException('exports/ klasörü bulunamadı.');
        }

        $ks = KsPathResolver::resolve(isset($options['ks_path']) ? (string) $options['ks_path'] : null);
        if (! $ks['exists']) {
            throw new \RuntimeException('ks.txt bulunamadı: ' . $ks['path']);
        }

        $updateContent = ! empty($options['update_content']);
        $applyDb = ! empty($options['apply_db']);

        $service = new KsSyncService($this->exportDir);
        $report = $service->sync($ks['path'], $updateContent);

        $reportPath = $this->exportDir . '/sync_report.json';
        file_put_contents($reportPath, json_encode($report, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT));

        $logs[] = 'ks.txt senkron tamamlandı.';
        $logs[] = "Kaynak: {$ks['path']}";
        $logs[] = "Kaynak güncellenen: {$report['sources_updated']}";
        $logs[] = "Atıf: ok={$report['parse_ok']}, partial={$report['parse_partial']}, manual={$report['parse_manual']}";
        $logs[] = "Nakleden tag link: {$report['narrator_tag_links']} (eşleşmeyen: {$report['narrator_tag_unmatched']})";
        $logs[] = "Rapor: $reportPath";

        if ($applyDb) {
            $applier = new KsSyncDatabaseApplier(Database::connection(), $this->exportDir);
            $applier->apply();
            $logs[] = 'MySQL güncellendi.';
            $logs[] = 'Not: sync sonrası nakleden linkleri eksikse "Nakleden linklerini yeniden oluştur" işlemini çalıştırın.';
        }

        return $report;
    }

    /**
     * @param array{path: string, exists: bool, checked: list<string>} $ks
     * @return list<array<string, mixed>>
     */
    private function taskDefinitions(array $ks): array
    {
        $exportOk = is_dir($this->exportDir);
        $httpdocsOk = is_dir($this->httpdocsDir);

        return [
            [
                'id' => 'generate-sitemap',
                'name' => 'Sitemap Üret',
                'description' => 'SEO sitemap ve robots.txt dosyalarını httpdocs/ altına yazar.',
                'script' => 'api/database/generate_sitemap.php',
                'danger' => 'low',
                'can_run' => $exportOk && $httpdocsOk,
                'blocked_reason' => ! $exportOk ? 'exports/ klasörü yok' : (! $httpdocsOk ? 'httpdocs/ klasörü yok' : null),
            ],
            [
                'id' => 'rebuild-narrator-links',
                'name' => 'Nakleden Linklerini Yeniden Oluştur',
                'description' => 'Kaynak (koleksiyon/kitap) linklerini koruyarak nakleden etiket bağlantılarını MySQL\'den yeniden üretir.',
                'script' => 'api/database/rebuild_narrator_tag_links.php --apply-db',
                'danger' => 'medium',
                'can_run' => true,
                'blocked_reason' => null,
            ],
            [
                'id' => 'fix-narrator-honorifics',
                'name' => 'Nakleden Unvanlarını Düzelt',
                'description' => '(r.a.) ve (r.anha) unvanlarını hadith_narrators ve hadith_tags tablolarında düzeltir.',
                'script' => 'api/database/fix_narrator_honorifics.php --apply-db',
                'danger' => 'medium',
                'can_run' => true,
                'blocked_reason' => null,
            ],
            [
                'id' => 'cleanup-empty-tags',
                'name' => 'Boş Nakleden ve Kaynakları Temizle',
                'description' => 'Hadis bağlantısı olmayan nakleden, kitap ve koleksiyon etiketlerini siler. Alt kitabı veya atıf kaydı olan koleksiyonlara dokunmaz; rezin gibi gizli koleksiyonları korur.',
                'script' => 'api/database/cleanup_empty_tags.php --apply-db',
                'danger' => 'medium',
                'can_run' => true,
                'blocked_reason' => null,
                'options' => [
                    'dry_run' => ['type' => 'boolean', 'label' => 'Önizleme (silmeden)', 'default' => false],
                ],
            ],
            [
                'id' => 'sync-from-ks',
                'name' => 'ks.txt Senkron',
                'description' => 'ks.txt dosyasından hadis kaynaklarını, atıfları ve etiket bağlantılarını günceller. İsteğe bağlı MySQL uygulaması.',
                'script' => 'api/database/sync_from_ks.php --apply-db',
                'danger' => 'high',
                'can_run' => $exportOk && $ks['exists'],
                'blocked_reason' => ! $exportOk ? 'exports/ klasörü yok' : (! $ks['exists'] ? 'ks.txt bulunamadı: ' . $ks['path'] : null),
                'options' => [
                    'apply_db' => ['type' => 'boolean', 'label' => 'MySQL\'e uygula', 'default' => true],
                    'update_content' => ['type' => 'boolean', 'label' => 'Hadis metnini de güncelle', 'default' => false],
                ],
                'ks_path' => $ks['path'],
            ],
        ];
    }

    private function countJsonRows(string $file): int
    {
        $path = $this->exportDir . '/' . $file;
        if (! is_file($path)) {
            return 0;
        }

        $data = json_decode((string) file_get_contents($path), true);

        return is_array($data) ? count($data) : 0;
    }
}
