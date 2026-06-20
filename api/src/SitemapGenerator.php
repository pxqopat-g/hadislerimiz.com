<?php

declare(strict_types=1);

namespace App;

/**
 * SEO sitemap dosyalarını export/veritabanı verisinden üretir.
 */
final class SitemapGenerator
{
    private const BASE_URL = 'https://www.hadislerimiz.com';

    /** @var list<array{loc: string, lastmod: string|null, changefreq: string, priority: string}> */
    private array $staticUrls = [];

    public function __construct(
        private readonly string $exportDir,
        private readonly ?\PDO $pdo = null,
    ) {
        $this->staticUrls = [
            ['loc' => '/', 'lastmod' => null, 'changefreq' => 'daily', 'priority' => '1.0'],
            ['loc' => '/hadisler', 'lastmod' => null, 'changefreq' => 'weekly', 'priority' => '0.9'],
            ['loc' => '/kategoriler', 'lastmod' => null, 'changefreq' => 'weekly', 'priority' => '0.9'],
            ['loc' => '/kaynaklar', 'lastmod' => null, 'changefreq' => 'weekly', 'priority' => '0.9'],
            ['loc' => '/nakledenler', 'lastmod' => null, 'changefreq' => 'weekly', 'priority' => '0.9'],
            ['loc' => '/kuran', 'lastmod' => null, 'changefreq' => 'monthly', 'priority' => '0.8'],
            ['loc' => '/namaz-vakitleri', 'lastmod' => null, 'changefreq' => 'daily', 'priority' => '0.8'],
            ['loc' => '/dini-gunler', 'lastmod' => null, 'changefreq' => 'weekly', 'priority' => '0.7'],
            ['loc' => '/veri-kaynaklari', 'lastmod' => null, 'changefreq' => 'yearly', 'priority' => '0.6'],
            ['loc' => '/sss', 'lastmod' => null, 'changefreq' => 'monthly', 'priority' => '0.6'],
            ['loc' => '/yasal', 'lastmod' => null, 'changefreq' => 'yearly', 'priority' => '0.5'],
            ['loc' => '/blog', 'lastmod' => null, 'changefreq' => 'weekly', 'priority' => '0.7'],
            ['loc' => '/iletisim', 'lastmod' => null, 'changefreq' => 'yearly', 'priority' => '0.5'],
        ];

        foreach (SurahSlug::all() as $slug) {
            $this->staticUrls[] = [
                'loc' => '/kuran/' . $slug,
                'lastmod' => null,
                'changefreq' => 'monthly',
                'priority' => '0.75',
            ];
        }
    }

    /**
     * @return array<string, int>
     */
    public function generate(string $outputDir): array
    {
        if (! is_dir($outputDir) && ! mkdir($outputDir, 0755, true) && ! is_dir($outputDir)) {
            throw new \RuntimeException("Sitemap çıktı klasörü oluşturulamadı: $outputDir");
        }

        $hadithUrls = $this->buildHadithUrls();
        $categoryUrls = $this->buildCategoryUrls();
        $tagUrls = $this->buildTagUrls();
        $blogUrls = $this->buildBlogUrls();

        $this->writeUrlset($outputDir . '/sitemap-static.xml', $this->staticUrls);
        $this->writeUrlset($outputDir . '/sitemap-hadiths.xml', $hadithUrls);
        $this->writeUrlset($outputDir . '/sitemap-categories.xml', $categoryUrls);
        $this->writeUrlset($outputDir . '/sitemap-tags.xml', $tagUrls);
        $this->writeUrlset($outputDir . '/sitemap-blog.xml', $blogUrls);

        $this->writeSitemapIndex($outputDir . '/sitemap.xml', [
            'sitemap-static.xml',
            'sitemap-hadiths.xml',
            'sitemap-categories.xml',
            'sitemap-tags.xml',
            'sitemap-blog.xml',
        ]);

        return [
            'static' => count($this->staticUrls),
            'hadiths' => count($hadithUrls),
            'categories' => count($categoryUrls),
            'tags' => count($tagUrls),
            'blog' => count($blogUrls),
            'total' => count($this->staticUrls) + count($hadithUrls) + count($categoryUrls) + count($tagUrls) + count($blogUrls),
        ];
    }

    /**
     * @return list<array{loc: string, lastmod: string|null, changefreq: string, priority: string}>
     */
    private function buildHadithUrls(): array
    {
        $categorySlugs = $this->loadCategorySlugMap();
        $lastmodMap = $this->loadHadithLastmodMap();

        $urls = [];
        foreach ($this->loadHadithRows() as $row) {
            $categoryId = $row['category_id'];
            $categorySlug = $categoryId !== null ? ($categorySlugs[$categoryId] ?? null) : null;
            $slug = HadithSlug::make($categorySlug, (string) ($row['narrator'] ?? ''));

            $id = (int) $row['id'];
            $lastmod = $lastmodMap[$id] ?? ($row['created_at'] ?? null);

            $urls[] = [
                'loc' => '/hadisler/' . $id . '/' . rawurlencode($slug),
                'lastmod' => $this->formatLastmod($lastmod),
                'changefreq' => 'monthly',
                'priority' => '0.7',
            ];
        }

        return $urls;
    }

    /**
     * Hadis basina gercek son guncelleme tarihi (updated_at varsa onu, yoksa created_at).
     * Veritabani baglantisi yoksa bos doner; bu durumda JSON'daki created_at kullanilir.
     *
     * @return array<int, string>
     */
    private function loadHadithLastmodMap(): array
    {
        if ($this->pdo === null) {
            return [];
        }

        try {
            $stmt = $this->pdo->query(
                'SELECT id, GREATEST(created_at, COALESCE(updated_at, created_at)) AS lastmod FROM hadiths'
            );
            if ($stmt === false) {
                return [];
            }

            $map = [];
            foreach ($stmt->fetchAll(\PDO::FETCH_ASSOC) as $row) {
                $map[(int) $row['id']] = (string) $row['lastmod'];
            }

            return $map;
        } catch (\PDOException) {
            return [];
        }
    }

    /**
     * @return array<int, string>
     */
    private function loadCategorySlugMap(): array
    {
        $map = [];
        foreach ($this->readJson('hadith_categories.json') as $row) {
            if (! isset($row['id'], $row['slug'])) {
                continue;
            }
            $map[(int) $row['id']] = (string) $row['slug'];
        }

        return $map;
    }

    /**
     * @return list<array{loc: string, lastmod: string|null, changefreq: string, priority: string}>
     */
    private function buildCategoryUrls(): array
    {
        $urls = [];
        foreach ($this->readJson('hadith_categories.json') as $row) {
            if ((int) ($row['hadith_count'] ?? 0) <= 0) {
                continue;
            }
            $urls[] = [
                'loc' => '/hadisler/kategori/' . rawurlencode((string) $row['slug']),
                'lastmod' => $this->formatLastmod($row['created_at'] ?? null),
                'changefreq' => 'weekly',
                'priority' => '0.6',
            ];
        }

        return $urls;
    }

    /**
     * @return list<array{loc: string, lastmod: string|null, changefreq: string, priority: string}>
     */
    private function buildTagUrls(): array
    {
        $urls = [];
        foreach ($this->readJson('hadith_tags.json') as $row) {
            if ((int) ($row['hadith_count'] ?? 0) <= 0) {
                continue;
            }

            $type = (string) ($row['type'] ?? '');
            $slug = (string) ($row['slug'] ?? '');
            if ($slug === '') {
                continue;
            }

            if ($type === 'collection') {
                if (TagFilters::isHiddenCollection($slug)) {
                    continue;
                }
                $loc = '/kaynaklar/' . rawurlencode($slug);
            } elseif ($type === 'book') {
                $loc = '/kaynaklar/kitap/' . rawurlencode($slug);
            } elseif ($type === 'narrator') {
                $loc = '/nakledenler/' . rawurlencode($slug);
            } else {
                continue;
            }

            $urls[] = [
                'loc' => $loc,
                'lastmod' => null,
                'changefreq' => 'weekly',
                'priority' => $type === 'narrator' ? '0.6' : '0.5',
            ];
        }

        return $urls;
    }

    /**
     * @return list<array{loc: string, lastmod: string|null, changefreq: string, priority: string}>
     */
    private function buildBlogUrls(): array
    {
        $urls = [];
        foreach ($this->readJson('blog_posts.json') as $row) {
            if (($row['status'] ?? 'published') !== 'published') {
                continue;
            }
            $slug = (string) ($row['slug'] ?? '');
            if ($slug === '') {
                continue;
            }
            $urls[] = [
                'loc' => '/blog/' . rawurlencode($slug),
                'lastmod' => $this->formatLastmod($row['updated_at'] ?? null),
                'changefreq' => 'monthly',
                'priority' => '0.6',
            ];
        }

        return $urls;
    }

    /**
     * @return list<array{id: int, created_at: string|null, category_id: int|null, narrator: string}>
     */
    private function loadHadithRows(): array
    {
        $path = $this->exportDir . '/hadiths.json';
        if (! is_file($path)) {
            return [];
        }

        $rows = [];
        $json = json_decode((string) file_get_contents($path), true);
        if (! is_array($json)) {
            return [];
        }

        foreach ($json as $row) {
            $rows[] = [
                'id' => (int) $row['id'],
                'created_at' => isset($row['created_at']) ? (string) $row['created_at'] : null,
                'category_id' => isset($row['category_id']) ? (int) $row['category_id'] : null,
                'narrator' => isset($row['narrator']) ? (string) $row['narrator'] : '',
            ];
        }

        return $rows;
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function readJson(string $file): array
    {
        $path = $this->exportDir . '/' . $file;
        if (! is_file($path)) {
            return [];
        }

        $data = json_decode((string) file_get_contents($path), true);

        return is_array($data) ? $data : [];
    }

    /**
     * @param list<array{loc: string, lastmod: string|null, changefreq: string, priority: string}> $urls
     */
    private function writeUrlset(string $path, array $urls): void
    {
        $handle = fopen($path, 'wb');
        if ($handle === false) {
            throw new \RuntimeException("Sitemap yazılamadı: $path");
        }

        fwrite($handle, '<?xml version="1.0" encoding="UTF-8"?>' . "\n");
        fwrite($handle, '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' . "\n");

        foreach ($urls as $url) {
            fwrite($handle, $this->renderUrl($url));
        }

        fwrite($handle, '</urlset>' . "\n");
        fclose($handle);
    }

    /**
     * @param list<string> $files
     */
    private function writeSitemapIndex(string $path, array $files): void
    {
        $today = date('Y-m-d');
        $lines = ['<?xml version="1.0" encoding="UTF-8"?>', '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'];

        foreach ($files as $file) {
            $loc = htmlspecialchars(self::BASE_URL . '/' . ltrim($file, '/'), ENT_XML1 | ENT_QUOTES, 'UTF-8');
            $lines[] = '  <sitemap>';
            $lines[] = "    <loc>{$loc}</loc>";
            $lines[] = "    <lastmod>{$today}</lastmod>";
            $lines[] = '  </sitemap>';
        }

        $lines[] = '</sitemapindex>';
        file_put_contents($path, implode("\n", $lines) . "\n");
    }

    /**
     * @param array{loc: string, lastmod: string|null, changefreq: string, priority: string} $url
     */
    private function renderUrl(array $url): string
    {
        $loc = htmlspecialchars(self::BASE_URL . $url['loc'], ENT_XML1 | ENT_QUOTES, 'UTF-8');
        $lines = ["  <url>", "    <loc>{$loc}</loc>"];

        if ($url['lastmod'] !== null) {
            $lines[] = '    <lastmod>' . htmlspecialchars($url['lastmod'], ENT_XML1 | ENT_QUOTES, 'UTF-8') . '</lastmod>';
        }

        $lines[] = '    <changefreq>' . $url['changefreq'] . '</changefreq>';
        $lines[] = '    <priority>' . $url['priority'] . '</priority>';
        $lines[] = '  </url>';

        return implode("\n", $lines) . "\n";
    }

    private function formatLastmod(?string $value): ?string
    {
        if ($value === null || trim($value) === '') {
            return null;
        }

        $timestamp = strtotime($value);
        if ($timestamp === false) {
            return null;
        }

        return date('Y-m-d', $timestamp);
    }
}
