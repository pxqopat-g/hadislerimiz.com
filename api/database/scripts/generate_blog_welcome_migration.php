<?php

declare(strict_types=1);

$root = dirname(__DIR__, 3);
$mdPath = $root . '/content/blog/hadislerimiz-coma-hos-geldiniz.md';
$content = file_get_contents($mdPath);
if ($content === false) {
    fwrite(STDERR, "Markdown dosyası okunamadı: {$mdPath}\n");
    exit(1);
}

$escaped = str_replace("'", "''", $content);
$excerpt = 'Hz. Peygamber\'in (s.a.v.) hadis-i şeriflerini, Kur\'an-ı Kerim\'i ve günlük ibadet araçlarını tek bir yerde keşfedin. Üyelik gerekmeden neler yapabileceğinizi ve ücretsiz hesabın size neler kazandırdığını adım adım anlatıyoruz.';
$excerptSql = str_replace("'", "''", $excerpt);

$sql = "-- İlk blog yazısı: Site Rehberi kategorisi ve hoş geldiniz yazısı\n"
    . "INSERT INTO blog_categories (name, slug)\n"
    . "SELECT 'Site Rehberi', 'site-rehberi'\n"
    . "WHERE NOT EXISTS (SELECT 1 FROM blog_categories WHERE slug = 'site-rehberi');\n\n"
    . "INSERT INTO blog_posts (slug, title, excerpt, content, cover_image, status, published_at, category_id)\n"
    . "SELECT\n"
    . "  'hadislerimiz-coma-hos-geldiniz',\n"
    . "  'Hadislerimiz.com''a Hoş Geldiniz: Siteyi Keşfetmeye Başlayın',\n"
    . "  '" . $excerptSql . "',\n"
    . "  '" . $escaped . "',\n"
    . "  NULL,\n"
    . "  'published',\n"
    . "  NOW(),\n"
    . "  bc.id\n"
    . "FROM blog_categories bc\n"
    . "WHERE bc.slug = 'site-rehberi'\n"
    . "  AND NOT EXISTS (SELECT 1 FROM blog_posts WHERE slug = 'hadislerimiz-coma-hos-geldiniz');\n";

$outPath = $root . '/api/database/migrations/021_blog_welcome_post_seed.sql';
file_put_contents($outPath, $sql);
echo "Wrote {$outPath}\n";
