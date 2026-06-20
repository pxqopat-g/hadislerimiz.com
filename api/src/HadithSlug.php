<?php

declare(strict_types=1);

namespace App;

/**
 * Hadis URL'leri icin anahtar kelimeli slug uretir.
 *
 * Hem API cevaplarinda (HadithHelper), hem bot prerender'inda (Prerenderer),
 * hem de sitemap uretiminde (SitemapGenerator) AYNI mantik kullanilmali ki
 * kanonik URL'ler her yerde tutarli olsun.
 */
final class HadithSlug
{
    /**
     * Kategori slug'i varsa onu, yoksa nakledenden turetilmis slug'i kullanir.
     */
    public static function make(?string $categorySlug, ?string $narrator): string
    {
        $base = $categorySlug !== null ? trim($categorySlug) : '';

        if ($base === '' && $narrator !== null) {
            $base = self::slugify($narrator);
        }

        return $base !== '' ? $base : 'hadis';
    }

    public static function slugify(string $text): string
    {
        $text = trim($text);
        if ($text === '') {
            return '';
        }

        $map = [
            'ç' => 'c', 'Ç' => 'c', 'ğ' => 'g', 'Ğ' => 'g', 'ı' => 'i', 'İ' => 'i',
            'ö' => 'o', 'Ö' => 'o', 'ş' => 's', 'Ş' => 's', 'ü' => 'u', 'Ü' => 'u',
            'â' => 'a', 'Â' => 'a', 'î' => 'i', 'Î' => 'i', 'û' => 'u', 'Û' => 'u',
        ];
        $text = strtr($text, $map);
        $text = mb_strtolower($text, 'UTF-8');
        $text = preg_replace('/[^a-z0-9]+/u', '-', $text) ?? '';

        return trim($text, '-');
    }
}
