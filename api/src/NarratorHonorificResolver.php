<?php

declare(strict_types=1);

namespace App;

/**
 * Nakleden unvanlarını isim kalıplarına göre çözümler.
 *
 * (s.a.v.) nakleden listesinde kullanılmaz.
 * (r.a.) / (r.anha) sahabe için; tabiin ve sonrası için boş.
 */
final class NarratorHonorificResolver
{
    /** @var list<string> */
    private const TABIIN_MARKERS = [
        'imam malik', 'imam sufyane', 'imam muhammed', 'imam ahmad',
        'hasan el basri', 'ibnu sirin', 'ibnu siirin', 'ez zuhri', 'el bakir',
        'es sevri', 'el evzai', 'el evza', 'el kesai', 'el ehram',
    ];

    /** @var list<string> */
    private const TABIIN_NISBAS = [
        'el basri', 'el kufi', 'el mekki', 'el medeni', 'el himsi', 'el horasi',
        'el velesi', 'el yemani', 'ez zuhri', 'el bakir', 'el evza', 'es sevri',
        'el evzai', 'el devraki', 'el kesai', 'el ehram', 'el ilahi', 'el ezdi',
        'el semed', 'el ahwaz', 'el isbahan', 'el belhi', 'el hemse', 'el urfili',
        'el cevni', 'el humsi',
    ];

    /** @var list<string> */
    private const SAHABA_IBN_FRAGMENTS = [
        'abdullah ibnu abbas', 'abdullah ibnu omer', 'abdullah ibnu mesud',
        'abdullah ibnu amr', 'abdullah ibnu busr', 'abdullah ibnu esam',
        'abdullah ibnu ca fer', 'abdullah ibnu cafer', 'abdullah ibnu mugaffel',
        'anas ibnu malik', 'cabir ibnu abdullah', 'jabir ibnu abdullah',
        'muaz ibnu cebel', 'saad ibnu abi waqqas', 'ubey ibnu kab',
        'halid ibnu velid', 'amr ibnu as', 'zubeyr ibnu avvam',
        'talha ibnu ubeydillah', 'ali ibnu ebi talib', 'hasan ibnu ali',
        'husayn ibnu ali', 'ibnu abbas', 'ibnu omer', 'ibni omer', 'ibn i omer',
        'ibnu mesud', 'ibnu amr', 'ibnu malik', 'ibnu abdullah el ensari',
        'ubade ibnus samit', 'ubadetu bnus samit', 'ubadetubnus samit',
        'huzeyfetu bnul yeman', 'huzeyfe ibnu lyeman', 'nevvas ibnu seman',
        'irbaz ibnu sariye', 'suheyb ibnu sinan', 'sehl ibnu ebi umame',
        'hanzala ibnu r rebi', 'tarik ibnu sihab', 'amr ibnu ebi lahvas',
        'yezid ibnu erkam', 'abdullah ibnu muaviye', 'sufyan ibnu abdillah',
        'behz ibnu hakim', 'serrid ibnu suueyd', 'yahya ibnu yagmur',
        'vehb ibnu munabbih', 'ubeydullah ibnu adiy', 'tarik el ascai',
    ];

    /** @var list<string> */
    private const SAHABA_NAMES = [
        'Aişe', 'Hafsa', 'Fatıma', 'Zeynep', 'Ümmü Seleme', 'Ümmü Habibe',
        'Ümmü Salama', 'Zeyneb', 'Sevde', 'Meymune', 'Cüveyriye', 'Sefina',
        'Ümeyme bintu Rukayka',
        'Ebu Hüreyre', 'Ebu Bekir', 'Ebu Musa', 'Ebu Derda', 'Ebu Said', 'Ebu Seid',
        'Ebu Zerr', 'Ebu Zer', 'Ebu Talha', 'Ebu Ubeyde', 'Ebu Hureyra',
        'Ömer', 'Osman', 'Ali', 'Talha', 'Zubeyr', 'Saad', 'Bilal', 'Selman',
        'Mikdad', 'Hamza', 'Abbas', 'Muaviye', 'Enes', 'Anes',
        'İbn-i Ömer', 'Ubade İbnus-Samit', "Ubadetu'bnu's-Samit",
        'Huzeyfetu\'bnu\'l-Yeman', 'Huzeyfe İbnu\'l-Yemen',
        'Nevvas İbnu Seman', 'İrbaz İbnu Sariye', 'Süheyb İbnu Sinan',
        'Sehl İbnu Ebi Ümame', 'Hanzala İbnu\'r-Rebi el-Esedi',
        'Tarık İbnu Şihab', 'Amr İbnu Ebi\'l-Ahvas', 'Yezid İbnu Erkam',
        'Abdullah İbnu Ca\'fer', 'Abdullah İbnu Muaviye el\'Gaziri',
        'Süfyan İbnu Abdillah es-Sakafi', 'Behz İbnu Hakim',
        'eş-Şerrid İbnu\'s-Süueyd es-Sakafi', 'Yahya İbnu Yağmur',
        'Vehb İbnu Münebbih', 'Ubeydullah İbnu Adiy İbnu\'l-Hıyar',
        'Tarık el-Eşca\'i', 'Cabir İbnu Abdullah', 'Muaz ibnu Cebel el-Ensari',
    ];

    /** @var list<string> */
    private const FEMALE_RAW = [
        'Aişe', 'Hafsa', 'Fatıma', 'Zeynep', 'Ümmü', 'Ummu', 'Bintu', 'Binti',
        'Zeyneb', 'Sevde', 'Meymune', 'Cüveyriye', 'Ensariyye', 'Ensariye',
        'Validetu', 'Validet', 'Hanım', 'Kızı', 'Kardeşi',
    ];

    public function resolve(string $name): ?string
    {
        $normalized = $this->normalize($name);
        if ($normalized === '') {
            return null;
        }

        if ($this->isTabiinOrLater($normalized)) {
            return null;
        }

        if ($this->isKnownSahabi($normalized)) {
            return $this->isFemale($normalized) ? '(r.anha)' : '(r.a.)';
        }

        if ($this->hasSahabaNisba($normalized)) {
            return $this->isFemale($normalized) ? '(r.anha)' : '(r.a.)';
        }

        if ($this->isEbuSahabi($normalized)) {
            return '(r.a.)';
        }

        return null;
    }

    private function normalize(string $name): string
    {
        $name = mb_strtolower(trim($name), 'UTF-8');
        $map = [
            'ı' => 'i', 'İ' => 'i', 'i̇' => 'i',
            'ş' => 's', 'ğ' => 'g', 'ü' => 'u', 'ö' => 'o', 'ç' => 'c',
            'â' => 'a', 'î' => 'i', 'û' => 'u', "'" => '', '’' => '', '-' => ' ',
            '’' => '', '`' => '',
        ];
        $name = strtr($name, $map);
        $name = preg_replace('/[^a-z0-9\s]/u', ' ', $name) ?? $name;

        return trim(preg_replace('/\s+/u', ' ', $name) ?? $name);
    }

    private function primaryName(string $normalized): string
    {
        $withoutParens = preg_replace('/\s*\([^)]*\)\s*/u', ' ', $normalized) ?? $normalized;

        return trim(preg_replace('/\s+/u', ' ', $withoutParens) ?? $withoutParens);
    }

    private function isKnownSahabi(string $normalized): bool
    {
        foreach (self::SAHABA_IBN_FRAGMENTS as $candidate) {
            $nc = $this->normalize($candidate);
            if ($nc !== '' && (str_contains($normalized, $nc) || str_contains($this->primaryName($normalized), $nc))) {
                return true;
            }
        }

        $primary = $this->primaryName($normalized);
        foreach (self::SAHABA_NAMES as $candidate) {
            $nc = $this->normalize($candidate);
            if ($nc === '') {
                continue;
            }
            if ($primary === $nc || str_starts_with($primary, $nc . ' ')
                || $normalized === $nc || str_starts_with($normalized, $nc . ' ')) {
                return true;
            }
        }

        return false;
    }

    private function isTabiinOrLater(string $normalized): bool
    {
        $primary = $this->primaryName($normalized);

        foreach (self::TABIIN_MARKERS as $marker) {
            if (str_contains($primary, $this->normalize($marker))) {
                return true;
            }
        }

        if (preg_match('/^imam\s+/u', $primary)) {
            return true;
        }

        foreach (self::TABIIN_NISBAS as $nisba) {
            if (str_contains($normalized, $nisba)) {
                return true;
            }
        }

        if (preg_match('/^muhammed\s+ibnu/u', $primary)) {
            return true;
        }

        if (preg_match('/\bibnu\s+muhammed/u', $normalized)) {
            return true;
        }

        if (substr_count($normalized, ' ibnu ') >= 2 || substr_count($normalized, ' ibni ') >= 2) {
            return true;
        }

        if (preg_match('/\b(cafer|yahya|isa|hasan|husayn)\s+ibnu\s+muhammed/u', $normalized)) {
            return true;
        }

        return false;
    }

    private function hasSahabaNisba(string $normalized): bool
    {
        foreach (['el ensari', 'ensariyye', 'ensariye', 'el muhacir', 'el huzali', 'el evs', 'el kudsi', 'el eshari', 'el hacemi', 'el asedi', 'es sakafi', 'el gafiri', 'el ascai'] as $nisba) {
            if (str_contains($normalized, $nisba)) {
                return true;
            }
        }

        return (bool) preg_match('/\bensari\b/u', $normalized);
    }

    private function isEbuSahabi(string $normalized): bool
    {
        $primary = $this->primaryName($normalized);
        if (! preg_match('/^ebu\s+/u', $primary)) {
            return false;
        }

        return ! preg_match('/\sibnu\s/u', $primary);
    }

    private function isFemale(string $normalized): bool
    {
        foreach (self::FEMALE_RAW as $pattern) {
            $np = $this->normalize($pattern);
            if ($np !== '' && str_contains($normalized, $np)) {
                return true;
            }
        }

        return (bool) preg_match('/\b(bintu|binti)\b/u', $normalized);
    }
}
