<?php

declare(strict_types=1);

namespace App;

use PDO;
use Throwable;

/**
 * Arama ve sosyal medya botlari icin sunucu tarafinda dolu HTML uretir.
 *
 * Gercek kullanicilar SPA'yi (index.html) almaya devam eder; bu sinif yalnizca
 * .htaccess tarafindan bot olarak isaretlenen istekler icin calistirilir.
 */
final class Prerenderer
{
    private const BASE_URL = 'https://www.hadislerimiz.com';
    private const SITE_NAME = 'Hadislerimiz.com';
    private const DEFAULT_TITLE = 'Hadislerimiz.com - Hadis-i Şeriflerimiz';
    private const DEFAULT_DESCRIPTION = "Hz. Peygamber'in (s.a.v.) hadis-i şeriflerini, İslami sözleri ve dua metinlerini keşfedin. Binlerce hadis, konularına göre kategorize edilmiş şekilde sunulmaktadır.";
    private const DEFAULT_IMAGE = self::BASE_URL . '/pictures/og-default.png';
    private const LIST_LIMIT = 24;

    public function __construct(
        private readonly PDO $pdo,
        private readonly string $template,
    ) {
    }

    /**
     * @return array{status?: int, body?: string, headers?: array<string,string>, redirect?: string}
     */
    public function render(string $uri): array
    {
        $rawPath = parse_url($uri, PHP_URL_PATH);
        $path = '/' . trim(rawurldecode((string) ($rawPath ?? '/')), '/');
        $segments = $path === '/' ? [] : explode('/', ltrim($path, '/'));

        $page = $this->route($segments, $path);

        if (isset($page['redirect'])) {
            return ['redirect' => $page['redirect']];
        }

        return [
            'status' => $page['status'] ?? 200,
            'body' => $this->inject($page),
        ];
    }

    /**
     * @param list<string> $segments
     * @return array<string, mixed>
     */
    private function route(array $segments, string $path): array
    {
        if ($segments === []) {
            return $this->home();
        }

        switch ($segments[0]) {
            case 'hadisler':
                if (count($segments) === 1) {
                    return $this->hadithList();
                }
                if ($segments[1] === 'kategori') {
                    return $this->categoryPage($segments[2] ?? '');
                }
                return $this->hadithDetail((int) $segments[1], $segments[2] ?? null);

            case 'kategoriler':
                return $this->categoriesIndex();

            case 'kaynaklar':
                if (count($segments) === 1) {
                    return $this->collectionsIndex();
                }
                if ($segments[1] === 'kitap') {
                    return $this->tagPage('book', $segments[2] ?? '');
                }
                return $this->tagPage('collection', $segments[1]);

            case 'nakledenler':
                if (count($segments) === 1) {
                    return $this->narratorsIndex();
                }
                return $this->tagPage('narrator', $segments[1]);

            case 'blog':
                if (count($segments) === 1) {
                    return $this->blogList();
                }
                return $this->blogPost($segments[1]);

            case 'kuran':
                return $this->quranPage($segments[1] ?? null);

            case 'namaz-vakitleri':
            case 'dini-gunler':
            case 'veri-kaynaklari':
            case 'sss':
            case 'yasal':
            case 'iletisim':
                return $this->staticPage($segments[0]);
        }

        return $this->home();
    }

    // ---------------------------------------------------------------------
    // Sayfa kurgulayicilar
    // ---------------------------------------------------------------------

    /** @return array<string, mixed> */
    private function home(): array
    {
        $rows = $this->fetchHadithList('1=1', [], 6);
        $body = '<main>'
            . '<h1>Hadislerimiz.com - Hadis-i Şeriflerimiz</h1>'
            . '<p>' . self::e(self::DEFAULT_DESCRIPTION) . '</p>'
            . $this->renderNavLinks()
            . '<h2>Hadislerden Seçmeler</h2>'
            . $this->renderHadithList($rows)
            . '</main>';

        return [
            'title' => null,
            'description' => self::DEFAULT_DESCRIPTION,
            'canonical' => '/',
            'ogType' => 'website',
            'jsonLd' => [$this->organizationJsonLd()],
            'body' => $body,
        ];
    }

    /** @return array<string, mixed> */
    private function hadithDetail(int $id, ?string $slug): array
    {
        $stmt = $this->pdo->prepare(HadithHelper::selectWithHonorific('h.id = ?'));
        $stmt->execute([$id]);
        $row = $stmt->fetch();

        if (!$row) {
            return $this->notFound('Hadis bulunamadı');
        }

        $hadith = HadithHelper::mapRow($row);
        $canonicalSlug = HadithSlug::make($hadith['category_slug'] ?? null, (string) ($hadith['narrator'] ?? ''));
        $canonicalPath = '/hadisler/' . $id . '/' . $canonicalSlug;

        if ($slug !== $canonicalSlug) {
            return ['redirect' => self::BASE_URL . $canonicalPath];
        }

        $citations = CitationHelper::forHadith($this->pdo, $id);
        $narratorLabel = $this->formatNarrator((string) $hadith['narrator'], $hadith['narrator_honorific'] ?? null);
        $listItemName = $this->hadithListItemName($hadith);
        $source = $this->buildSourceLabel($citations, (string) ($hadith['source_raw'] ?? $hadith['source'] ?? ''));

        $title = $this->hadithPageTitle($hadith);
        $description = $this->clip((string) $hadith['content'], 160);

        $breadcrumb = [
            ['name' => 'Ana Sayfa', 'path' => '/'],
            ['name' => 'Hadisler', 'path' => '/hadisler'],
        ];
        if (!empty($hadith['category_name']) && !empty($hadith['category_slug'])) {
            $breadcrumb[] = [
                'name' => (string) $hadith['category_name'],
                'path' => '/hadisler/kategori/' . $hadith['category_slug'],
            ];
        }
        $breadcrumb[] = ['name' => $listItemName, 'path' => $canonicalPath];

        $explanation = trim((string) ($hadith['explanation'] ?? ''));

        $categoryId = $hadith['category_id'] ?? null;
        $related = $categoryId !== null
            ? $this->fetchHadithList('h.category_id = ? AND h.id != ?', [(int) $categoryId, $id], 6)
            : [];

        $body = '<main>'
            . $this->renderBreadcrumb($breadcrumb)
            . '<article>'
            . '<h1>' . self::e($title) . '</h1>'
            . '<blockquote>' . self::e((string) $hadith['content']) . '</blockquote>'
            . '<p><strong>Nakleden:</strong> ' . self::e($narratorLabel) . '</p>'
            . ($source !== '' ? '<p><strong>Kaynak:</strong> ' . self::e($source) . '</p>' : '')
            . ($explanation !== '' ? '<section><h2>Açıklama</h2><p>' . self::e($explanation) . '</p></section>' : '')
            . '</article>'
            . ($related !== []
                ? '<section><h2>İlgili Hadisler</h2>' . $this->renderHadithList($related) . '</section>'
                : '')
            . '</main>';

        $articleLd = [
            '@context' => 'https://schema.org',
            '@type' => 'Article',
            'headline' => $title,
            'description' => $description,
        ];
        if ($explanation !== '') {
            $articleLd['articleBody'] = $explanation;
        }
        $articleLd['image'] = self::DEFAULT_IMAGE;
        $articleLd['author'] = ['@type' => 'Person', 'name' => $listItemName];
        $articleLd['publisher'] = [
            '@type' => 'Organization',
            'name' => self::SITE_NAME,
            'logo' => ['@type' => 'ImageObject', 'url' => self::DEFAULT_IMAGE],
        ];
        $articleLd['url'] = self::BASE_URL . $canonicalPath;

        $jsonLd = [$articleLd, $this->breadcrumbJsonLd($breadcrumb)];
        if ($related !== []) {
            $jsonLd[] = $this->itemListJsonLd($related, 'İlgili Hadisler');
        }

        return [
            'title' => $title,
            'description' => $description,
            'canonical' => $canonicalPath,
            'ogType' => 'article',
            'jsonLd' => $jsonLd,
            'body' => $body,
        ];
    }

    /** @return array<string, mixed> */
    private function hadithList(): array
    {
        $rows = $this->fetchHadithList('1=1', [], self::LIST_LIMIT);
        $breadcrumb = [
            ['name' => 'Ana Sayfa', 'path' => '/'],
            ['name' => 'Hadisler', 'path' => '/hadisler'],
        ];
        $body = '<main>'
            . $this->renderBreadcrumb($breadcrumb)
            . '<h1>Hadisler</h1>'
            . '<p>Hz. Peygamber (s.a.v.) hadis-i şeriflerini konularına göre keşfedin.</p>'
            . $this->renderHadithList($rows)
            . '</main>';

        return [
            'title' => 'Hadisler',
            'description' => "Binlerce hadis-i şerifi konularına göre keşfedin. Hz. Peygamber'in (s.a.v.) sözleri, kaynaklarıyla birlikte.",
            'canonical' => '/hadisler',
            'jsonLd' => [$this->breadcrumbJsonLd($breadcrumb)],
            'body' => $body,
        ];
    }

    /** @return array<string, mixed> */
    private function categoryPage(string $slug): array
    {
        $slug = trim($slug);
        $stmt = $this->pdo->prepare('SELECT id, name, slug, description FROM hadith_categories WHERE slug = ? LIMIT 1');
        $stmt->execute([$slug]);
        $cat = $stmt->fetch();

        if (!$cat) {
            return $this->notFound('Kategori bulunamadı');
        }

        $rows = $this->fetchHadithList('h.category_id = ?', [(int) $cat['id']], self::LIST_LIMIT);
        $name = (string) $cat['name'];
        $canonical = '/hadisler/kategori/' . $cat['slug'];
        $breadcrumb = [
            ['name' => 'Ana Sayfa', 'path' => '/'],
            ['name' => 'Hadisler', 'path' => '/hadisler'],
            ['name' => $name, 'path' => $canonical],
        ];

        $intro = trim((string) ($cat['description'] ?? ''));
        $defaultIntro = $name . ' konusundaki hadis-i şerifler.';

        $body = '<main>'
            . $this->renderBreadcrumb($breadcrumb)
            . '<h1>' . self::e($name) . ' ile İlgili Hadisler</h1>'
            . '<p>' . self::e($intro !== '' ? $intro : $defaultIntro) . '</p>'
            . $this->renderHadithList($rows)
            . '</main>';

        return [
            'title' => $name . ' ile İlgili Hadisler',
            'description' => $intro !== ''
                ? $this->clip($intro, 160)
                : $name . ' konusundaki hadis-i şerifleri kaynaklarıyla birlikte okuyun.',
            'canonical' => $canonical,
            'jsonLd' => [$this->breadcrumbJsonLd($breadcrumb)],
            'body' => $body,
        ];
    }

    /** @return array<string, mixed> */
    private function tagPage(string $type, string $slug): array
    {
        $slug = trim($slug);
        $stmt = $this->pdo->prepare('SELECT id, name, slug, type, description FROM hadith_tags WHERE slug = ? AND type = ? LIMIT 1');
        $stmt->execute([$slug, $type]);
        $tag = $stmt->fetch();

        if (!$tag) {
            return $this->notFound('Kayıt bulunamadı');
        }

        $idStmt = $this->pdo->prepare(
            'SELECT hadith_id FROM hadith_tag_links WHERE tag_id = ? ORDER BY hadith_id ASC LIMIT ' . self::LIST_LIMIT
        );
        $idStmt->execute([(int) $tag['id']]);
        $ids = array_map('intval', $idStmt->fetchAll(PDO::FETCH_COLUMN));
        $rows = $ids === [] ? [] : $this->fetchHadithListByIds($ids);

        $name = (string) $tag['name'];
        if ($type === 'collection') {
            $canonical = '/kaynaklar/' . $tag['slug'];
            $heading = $name . ' Hadisleri';
            $section = ['name' => 'Kaynaklar', 'path' => '/kaynaklar'];
        } elseif ($type === 'book') {
            $canonical = '/kaynaklar/kitap/' . $tag['slug'];
            $heading = $name . ' Hadisleri';
            $section = ['name' => 'Kaynaklar', 'path' => '/kaynaklar'];
        } else {
            $canonical = '/nakledenler/' . $tag['slug'];
            $heading = $name . ' Hadisleri';
            $section = ['name' => 'Nakledenler', 'path' => '/nakledenler'];
        }

        $breadcrumb = [
            ['name' => 'Ana Sayfa', 'path' => '/'],
            $section,
            ['name' => $name, 'path' => $canonical],
        ];

        $desc = trim((string) ($tag['description'] ?? ''));
        if ($desc === '') {
            $desc = $name . ' kaynağından/ravisinden nakledilen hadis-i şerifler.';
        }

        $body = '<main>'
            . $this->renderBreadcrumb($breadcrumb)
            . '<h1>' . self::e($heading) . '</h1>'
            . '<p>' . self::e($desc) . '</p>'
            . $this->renderHadithList($rows)
            . '</main>';

        return [
            'title' => $heading,
            'description' => $this->clip($desc, 160),
            'canonical' => $canonical,
            'jsonLd' => [$this->breadcrumbJsonLd($breadcrumb)],
            'body' => $body,
        ];
    }

    /** @return array<string, mixed> */
    private function blogPost(string $slug): array
    {
        $slug = trim($slug);
        $stmt = $this->pdo->prepare(
            "SELECT slug, title, excerpt, content, cover_image, published_at, updated_at
             FROM blog_posts WHERE slug = ? AND status = 'published' LIMIT 1"
        );
        $stmt->execute([$slug]);
        $post = $stmt->fetch();

        if (!$post) {
            return $this->notFound('Yazı bulunamadı');
        }

        $title = (string) $post['title'];
        $canonical = '/blog/' . $post['slug'];
        $excerpt = trim((string) ($post['excerpt'] ?? ''));
        $description = $excerpt !== '' ? $this->clip($excerpt, 160) : $this->clip(strip_tags((string) $post['content']), 160);
        $image = !empty($post['cover_image']) ? $this->absoluteUrl((string) $post['cover_image']) : self::DEFAULT_IMAGE;

        $breadcrumb = [
            ['name' => 'Ana Sayfa', 'path' => '/'],
            ['name' => 'Blog', 'path' => '/blog'],
            ['name' => $title, 'path' => $canonical],
        ];

        $body = '<main>'
            . $this->renderBreadcrumb($breadcrumb)
            . '<article>'
            . '<h1>' . self::e($title) . '</h1>'
            . ($excerpt !== '' ? '<p>' . self::e($excerpt) . '</p>' : '')
            . '<div>' . self::e(strip_tags((string) $post['content'])) . '</div>'
            . '</article>'
            . '</main>';

        $blogLd = [
            '@context' => 'https://schema.org',
            '@type' => 'BlogPosting',
            'headline' => $title,
            'description' => $description,
            'image' => $image,
            'datePublished' => $this->isoDate($post['published_at'] ?? null),
            'dateModified' => $this->isoDate($post['updated_at'] ?? null),
            'publisher' => [
                '@type' => 'Organization',
                'name' => self::SITE_NAME,
                'logo' => ['@type' => 'ImageObject', 'url' => self::DEFAULT_IMAGE],
            ],
            'url' => self::BASE_URL . $canonical,
        ];

        return [
            'title' => $title,
            'description' => $description,
            'canonical' => $canonical,
            'ogType' => 'article',
            'image' => $image,
            'jsonLd' => [$blogLd, $this->breadcrumbJsonLd($breadcrumb)],
            'body' => $body,
        ];
    }

    /** @return array<string, mixed> */
    private function blogList(): array
    {
        $stmt = $this->pdo->query(
            "SELECT slug, title, excerpt FROM blog_posts WHERE status = 'published'
             ORDER BY published_at DESC LIMIT " . self::LIST_LIMIT
        );
        $posts = $stmt ? $stmt->fetchAll(PDO::FETCH_ASSOC) : [];

        $items = '';
        foreach ($posts as $post) {
            $items .= '<li><a href="' . self::e('/blog/' . $post['slug']) . '">'
                . self::e((string) $post['title']) . '</a>'
                . (!empty($post['excerpt']) ? ' - ' . self::e($this->clip((string) $post['excerpt'], 120)) : '')
                . '</li>';
        }

        $breadcrumb = [
            ['name' => 'Ana Sayfa', 'path' => '/'],
            ['name' => 'Blog', 'path' => '/blog'],
        ];

        $body = '<main>'
            . $this->renderBreadcrumb($breadcrumb)
            . '<h1>Blog</h1>'
            . '<p>Hadis, sünnet ve İslami konular üzerine yazılar.</p>'
            . ($items !== '' ? '<ul>' . $items . '</ul>' : '')
            . '</main>';

        return [
            'title' => 'Blog',
            'description' => 'Hadis, sünnet ve İslami konular üzerine özgün blog yazıları.',
            'canonical' => '/blog',
            'jsonLd' => [$this->breadcrumbJsonLd($breadcrumb)],
            'body' => $body,
        ];
    }

    /** @return array<string, mixed> */
    private function categoriesIndex(): array
    {
        $stmt = $this->pdo->query(
            'SELECT name, slug FROM hadith_categories WHERE hadith_count > 0 ORDER BY name ASC'
        );
        $rows = $stmt ? $stmt->fetchAll(PDO::FETCH_ASSOC) : [];

        $items = '';
        foreach ($rows as $row) {
            $items .= '<li><a href="' . self::e('/hadisler/kategori/' . $row['slug']) . '">'
                . self::e((string) $row['name']) . '</a></li>';
        }

        $breadcrumb = [
            ['name' => 'Ana Sayfa', 'path' => '/'],
            ['name' => 'Kategoriler', 'path' => '/kategoriler'],
        ];

        $body = '<main>'
            . $this->renderBreadcrumb($breadcrumb)
            . '<h1>Hadis Kategorileri</h1>'
            . '<p>Hadis-i şerifleri konu başlıklarına göre keşfedin.</p>'
            . ($items !== '' ? '<ul>' . $items . '</ul>' : '')
            . '</main>';

        return [
            'title' => 'Hadis Kategorileri',
            'description' => 'Hadis-i şerifleri konularına göre kategorize edilmiş başlıklar altında keşfedin.',
            'canonical' => '/kategoriler',
            'jsonLd' => [$this->breadcrumbJsonLd($breadcrumb)],
            'body' => $body,
        ];
    }

    /** @return array<string, mixed> */
    private function collectionsIndex(): array
    {
        return $this->tagIndex(
            'collection',
            '/kaynaklar/',
            'Kaynaklar',
            'Hadis Kaynakları',
            'Kütüb-i Sitte ve diğer muteber hadis kaynaklarını keşfedin.',
            '/kaynaklar'
        );
    }

    /** @return array<string, mixed> */
    private function narratorsIndex(): array
    {
        return $this->tagIndex(
            'narrator',
            '/nakledenler/',
            'Nakledenler',
            'Hadis Nakledenler',
            'Hadisleri nakleden sahabe ve ravileri keşfedin.',
            '/nakledenler'
        );
    }

    /** @return array<string, mixed> */
    private function tagIndex(string $type, string $prefix, string $label, string $heading, string $desc, string $canonical): array
    {
        $stmt = $this->pdo->prepare(
            'SELECT name, slug FROM hadith_tags WHERE type = ? AND hadith_count > 0 ORDER BY hadith_count DESC LIMIT 200'
        );
        $stmt->execute([$type]);
        $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);

        $items = '';
        foreach ($rows as $row) {
            $items .= '<li><a href="' . self::e($prefix . $row['slug']) . '">'
                . self::e((string) $row['name']) . '</a></li>';
        }

        $breadcrumb = [
            ['name' => 'Ana Sayfa', 'path' => '/'],
            ['name' => $label, 'path' => $canonical],
        ];

        $body = '<main>'
            . $this->renderBreadcrumb($breadcrumb)
            . '<h1>' . self::e($heading) . '</h1>'
            . '<p>' . self::e($desc) . '</p>'
            . ($items !== '' ? '<ul>' . $items . '</ul>' : '')
            . '</main>';

        return [
            'title' => $heading,
            'description' => $desc,
            'canonical' => $canonical,
            'jsonLd' => [$this->breadcrumbJsonLd($breadcrumb)],
            'body' => $body,
        ];
    }

    /** @return array<string, mixed> */
    private function quranPage(?string $surahSlug): array
    {
        if ($surahSlug !== null && trim($surahSlug) !== '') {
            $stmt = $this->pdo->prepare('SELECT name, slug, arabic_name, verse_count FROM surahs WHERE slug = ? LIMIT 1');
            $stmt->execute([trim($surahSlug)]);
            $surah = $stmt->fetch();

            if ($surah) {
                $name = (string) $surah['name'];
                $canonical = '/kuran/' . $surah['slug'];
                $breadcrumb = [
                    ['name' => 'Ana Sayfa', 'path' => '/'],
                    ['name' => 'Kuran', 'path' => '/kuran'],
                    ['name' => $name . ' Suresi', 'path' => $canonical],
                ];
                $desc = $name . ' Suresi (' . $surah['arabic_name'] . ') - ' . $surah['verse_count'] . ' ayet. Arapça metni ve Türkçe meali.';
                $body = '<main>'
                    . $this->renderBreadcrumb($breadcrumb)
                    . '<h1>' . self::e($name . ' Suresi') . '</h1>'
                    . '<p>' . self::e($desc) . '</p>'
                    . '</main>';

                return [
                    'title' => $name . ' Suresi',
                    'description' => $desc,
                    'canonical' => $canonical,
                    'jsonLd' => [$this->breadcrumbJsonLd($breadcrumb)],
                    'body' => $body,
                ];
            }
        }

        $breadcrumb = [
            ['name' => 'Ana Sayfa', 'path' => '/'],
            ['name' => 'Kuran', 'path' => '/kuran'],
        ];
        $body = '<main>'
            . $this->renderBreadcrumb($breadcrumb)
            . '<h1>Kuran-ı Kerim</h1>'
            . '<p>Kuran-ı Kerim surelerini Arapça metni ve Türkçe meali ile okuyun.</p>'
            . '</main>';

        return [
            'title' => 'Kuran-ı Kerim',
            'description' => 'Kuran-ı Kerim surelerini Arapça metni ve Türkçe meali ile okuyun.',
            'canonical' => '/kuran',
            'jsonLd' => [$this->breadcrumbJsonLd($breadcrumb)],
            'body' => $body,
        ];
    }

    /** @return array<string, mixed> */
    private function staticPage(string $key): array
    {
        $meta = [
            'namaz-vakitleri' => ['Namaz Vakitleri', 'Türkiye ve dünya genelinde güncel namaz vakitlerini öğrenin.'],
            'dini-gunler' => ['Dini Günler ve Geceler', 'Dini günleri, kandilleri ve mübarek geceleri hicri ve miladi takvimle takip edin.'],
            'veri-kaynaklari' => ['Veri Kaynakları', 'Hadislerimiz.com içeriklerinde kullanılan veri kaynakları ve referanslar.'],
            'sss' => ['Sıkça Sorulan Sorular', 'Hadislerimiz.com hakkında sıkça sorulan sorular ve yanıtları.'],
            'yasal' => ['Yasal Bilgiler', 'Kullanım koşulları, gizlilik politikası ve yasal bilgiler.'],
            'iletisim' => ['İletişim', 'Hadislerimiz.com ile iletişime geçin, görüş ve önerilerinizi paylaşın.'],
        ];

        [$title, $desc] = $meta[$key] ?? [self::DEFAULT_TITLE, self::DEFAULT_DESCRIPTION];
        $breadcrumb = [
            ['name' => 'Ana Sayfa', 'path' => '/'],
            ['name' => $title, 'path' => '/' . $key],
        ];

        $body = '<main>'
            . $this->renderBreadcrumb($breadcrumb)
            . '<h1>' . self::e($title) . '</h1>'
            . '<p>' . self::e($desc) . '</p>'
            . '</main>';

        return [
            'title' => $title,
            'description' => $desc,
            'canonical' => '/' . $key,
            'jsonLd' => [$this->breadcrumbJsonLd($breadcrumb)],
            'body' => $body,
        ];
    }

    /** @return array<string, mixed> */
    private function notFound(string $message): array
    {
        $body = '<main><h1>' . self::e($message) . '</h1>'
            . '<p>Aradığınız sayfa bulunamadı. <a href="/">Ana sayfaya dönün</a>.</p></main>';

        return [
            'status' => 404,
            'title' => 'Sayfa Bulunamadı',
            'description' => $message,
            'canonical' => '/',
            'noindex' => true,
            'body' => $body,
        ];
    }

    // ---------------------------------------------------------------------
    // Veri yardimcilari
    // ---------------------------------------------------------------------

    /**
     * @param list<mixed> $params
     * @return list<array<string, mixed>>
     */
    private function fetchHadithList(string $where, array $params, int $limit): array
    {
        $sql = HadithHelper::selectListWithHonorific($where) . ' ORDER BY h.id ASC LIMIT ' . max(1, $limit);
        $stmt = $this->pdo->prepare($sql);
        $stmt->execute($params);

        return array_map([HadithHelper::class, 'mapListRow'], $stmt->fetchAll(PDO::FETCH_ASSOC));
    }

    /**
     * @param list<int> $ids
     * @return list<array<string, mixed>>
     */
    private function fetchHadithListByIds(array $ids): array
    {
        if ($ids === []) {
            return [];
        }
        $placeholders = implode(',', array_fill(0, count($ids), '?'));
        $sql = HadithHelper::selectListWithHonorific("h.id IN ($placeholders)")
            . ' ORDER BY FIELD(h.id, ' . implode(',', $ids) . ')';
        $stmt = $this->pdo->prepare($sql);
        $stmt->execute($ids);

        return array_map([HadithHelper::class, 'mapListRow'], $stmt->fetchAll(PDO::FETCH_ASSOC));
    }

    // ---------------------------------------------------------------------
    // HTML / JSON-LD yardimcilari
    // ---------------------------------------------------------------------

    /**
     * @param list<array<string, mixed>> $rows
     */
    private function renderHadithList(array $rows): string
    {
        if ($rows === []) {
            return '';
        }

        $items = '';
        foreach ($rows as $hadith) {
            $slug = HadithSlug::make($hadith['category_slug'] ?? null, (string) ($hadith['narrator'] ?? ''));
            $url = '/hadisler/' . (int) $hadith['id'] . '/' . $slug;
            $narrator = $this->formatNarrator((string) $hadith['narrator'], $hadith['narrator_honorific'] ?? null);
            $items .= '<li><a href="' . self::e($url) . '">'
                . self::e($this->clip((string) $hadith['content'], 140)) . '</a>'
                . ' <span>' . self::e($narrator) . '</span></li>';
        }

        return '<ul>' . $items . '</ul>';
    }

    private function renderNavLinks(): string
    {
        $links = [
            '/hadisler' => 'Hadisler',
            '/kategoriler' => 'Kategoriler',
            '/kaynaklar' => 'Kaynaklar',
            '/nakledenler' => 'Nakledenler',
            '/kuran' => 'Kuran-ı Kerim',
            '/namaz-vakitleri' => 'Namaz Vakitleri',
            '/dini-gunler' => 'Dini Günler',
            '/blog' => 'Blog',
        ];
        $items = '';
        foreach ($links as $href => $label) {
            $items .= '<li><a href="' . self::e($href) . '">' . self::e($label) . '</a></li>';
        }

        return '<nav><ul>' . $items . '</ul></nav>';
    }

    /**
     * @param list<array{name: string, path: string}> $crumbs
     */
    private function renderBreadcrumb(array $crumbs): string
    {
        $parts = [];
        foreach ($crumbs as $crumb) {
            $parts[] = '<a href="' . self::e($crumb['path']) . '">' . self::e($crumb['name']) . '</a>';
        }

        return '<nav aria-label="breadcrumb"><p>' . implode(' / ', $parts) . '</p></nav>';
    }

    /**
     * @param list<array{name: string, path: string}> $crumbs
     * @return array<string, mixed>
     */
    private function breadcrumbJsonLd(array $crumbs): array
    {
        $items = [];
        foreach ($crumbs as $index => $crumb) {
            $items[] = [
                '@type' => 'ListItem',
                'position' => $index + 1,
                'name' => $crumb['name'],
                'item' => self::BASE_URL . $crumb['path'],
            ];
        }

        return [
            '@context' => 'https://schema.org',
            '@type' => 'BreadcrumbList',
            'itemListElement' => $items,
        ];
    }

    /**
     * @param list<array<string, mixed>> $rows
     * @return array<string, mixed>
     */
    private function itemListJsonLd(array $rows, string $name): array
    {
        $items = [];
        $position = 1;
        foreach ($rows as $hadith) {
            $slug = HadithSlug::make($hadith['category_slug'] ?? null, (string) ($hadith['narrator'] ?? ''));
            $items[] = [
                '@type' => 'ListItem',
                'position' => $position++,
                'item' => [
                    '@type' => 'Article',
                    'name' => $this->hadithListItemName($hadith),
                    'url' => self::BASE_URL . '/hadisler/' . (int) $hadith['id'] . '/' . $slug,
                ],
            ];
        }

        return [
            '@context' => 'https://schema.org',
            '@type' => 'ItemList',
            'name' => $name,
            'itemListElement' => $items,
        ];
    }

    /** @return array<string, mixed> */
    private function organizationJsonLd(): array
    {
        return [
            '@context' => 'https://schema.org',
            '@type' => 'Organization',
            'name' => self::SITE_NAME,
            'url' => self::BASE_URL . '/',
            'logo' => self::DEFAULT_IMAGE,
        ];
    }

    /**
     * @param list<array<string, mixed>> $citations
     */
    private function buildSourceLabel(array $citations, string $fallback): string
    {
        $labels = [];
        foreach ($citations as $citation) {
            $label = trim((string) ($citation['label'] ?? ''));
            if ($label !== '') {
                $labels[] = $label;
            }
        }

        return $labels !== [] ? implode(' | ', $labels) : trim($fallback);
    }

    private function formatNarrator(string $narrator, ?string $honorific): string
    {
        $narrator = trim($narrator);
        if ($narrator === '') {
            return $narrator;
        }

        return $honorific !== null && $honorific !== '' ? $narrator . ' ' . $honorific : $narrator;
    }

    /**
     * @param array<string, mixed> $hadith
     */
    private function hadithListItemName(array $hadith, int $maxLen = 100): string
    {
        $narrator = $this->formatNarrator((string) ($hadith['narrator'] ?? ''), $hadith['narrator_honorific'] ?? null);
        if ($narrator !== '') {
            return $narrator;
        }

        $content = trim((string) ($hadith['content'] ?? ''));
        if ($content !== '') {
            return $this->clip($content, $maxLen);
        }

        $category = trim((string) ($hadith['category_name'] ?? ''));
        if ($category !== '') {
            return $category;
        }

        return 'Hadis #' . (int) $hadith['id'];
    }

    /**
     * @param array<string, mixed> $hadith
     */
    private function hadithPageTitle(array $hadith): string
    {
        $narrator = $this->formatNarrator((string) ($hadith['narrator'] ?? ''), $hadith['narrator_honorific'] ?? null);
        if ($narrator !== '') {
            return $narrator . ' - Hadis';
        }

        return $this->hadithListItemName($hadith, 80) . ' - Hadis';
    }

    // ---------------------------------------------------------------------
    // Sablon enjeksiyonu
    // ---------------------------------------------------------------------

    /**
     * @param array<string, mixed> $page
     */
    private function inject(array $page): string
    {
        $html = $this->template;

        $title = $page['title'] ?? null;
        $fullTitle = $title === null ? self::DEFAULT_TITLE : ((string) $title . ' | ' . self::SITE_NAME);
        $description = (string) ($page['description'] ?? self::DEFAULT_DESCRIPTION);
        $canonical = self::BASE_URL . (string) ($page['canonical'] ?? '/');
        $ogType = (string) ($page['ogType'] ?? 'website');
        $image = (string) ($page['image'] ?? self::DEFAULT_IMAGE);
        $robots = !empty($page['noindex']) ? 'noindex, nofollow' : 'index, follow';

        $html = $this->replaceTitle($html, $fullTitle);
        $html = $this->replaceMeta($html, 'name', 'description', $description);
        $html = $this->replaceMeta($html, 'name', 'robots', $robots);
        $html = $this->replaceMeta($html, 'property', 'og:title', $fullTitle);
        $html = $this->replaceMeta($html, 'property', 'og:description', $description);
        $html = $this->replaceMeta($html, 'property', 'og:type', $ogType);
        $html = $this->replaceMeta($html, 'property', 'og:url', $canonical);
        $html = $this->replaceMeta($html, 'name', 'twitter:title', $fullTitle);
        $html = $this->replaceMeta($html, 'name', 'twitter:description', $description);
        $html = $this->replaceMeta($html, 'name', 'twitter:card', 'summary_large_image');
        $html = $this->replaceMeta($html, 'property', 'og:image', $image);
        $html = $this->replaceMeta($html, 'name', 'twitter:image', $image);
        $html = $this->replaceCanonical($html, $canonical);

        $extras = '';
        foreach ($page['jsonLd'] ?? [] as $ld) {
            $extras .= "\n    <script type=\"application/ld+json\">"
                . json_encode($ld, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG)
                . '</script>';
        }
        if ($extras !== '') {
            $html = str_replace('</head>', $extras . "\n  </head>", $html);
        }

        $body = (string) ($page['body'] ?? '');
        $html = str_replace('<div id="root"></div>', '<div id="root">' . $body . '</div>', $html);

        return $html;
    }

    private function replaceTitle(string $html, string $title): string
    {
        return preg_replace_callback(
            '#<title>.*?</title>#s',
            static fn (): string => '<title>' . self::e($title) . '</title>',
            $html,
            1
        ) ?? $html;
    }

    private function replaceMeta(string $html, string $attr, string $key, string $content): string
    {
        $pattern = '#<meta\s+' . preg_quote($attr, '#') . '="' . preg_quote($key, '#') . '"[^>]*>#i';
        $replacement = '<meta ' . $attr . '="' . $key . '" content="' . self::e($content) . '" />';

        $result = preg_replace_callback(
            $pattern,
            static fn (): string => $replacement,
            $html,
            1,
            $count
        );

        if ($result === null) {
            return $html;
        }

        if ($count === 0) {
            return str_replace('</head>', '    ' . $replacement . "\n  </head>", $result);
        }

        return $result;
    }

    private function replaceCanonical(string $html, string $href): string
    {
        $replacement = '<link rel="canonical" href="' . self::e($href) . '" />';
        $result = preg_replace_callback(
            '#<link\s+rel="canonical"[^>]*>#i',
            static fn (): string => $replacement,
            $html,
            1,
            $count
        );

        if ($result === null) {
            return $html;
        }

        if ($count === 0) {
            return str_replace('</head>', '    ' . $replacement . "\n  </head>", $result);
        }

        return $result;
    }

    private function absoluteUrl(string $url): string
    {
        if (str_starts_with($url, 'http://') || str_starts_with($url, 'https://')) {
            return $url;
        }

        return self::BASE_URL . '/' . ltrim($url, '/');
    }

    private function isoDate(mixed $value): ?string
    {
        if ($value === null || trim((string) $value) === '') {
            return null;
        }
        $timestamp = strtotime((string) $value);

        return $timestamp === false ? null : date('c', $timestamp);
    }

    private function clip(string $text, int $max): string
    {
        $text = trim(preg_replace('/\s+/u', ' ', $text) ?? $text);
        if (mb_strlen($text) <= $max) {
            return $text;
        }

        $slice = mb_substr($text, 0, $max);
        $lastSpace = mb_strrpos($slice, ' ');
        if ($lastSpace !== false && $lastSpace > 0) {
            $slice = mb_substr($slice, 0, $lastSpace);
        }

        return rtrim($slice) . '…';
    }

    private static function e(string $value): string
    {
        return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    }
}
