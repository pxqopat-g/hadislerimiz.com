<?php

declare(strict_types=1);

namespace App;

/**
 * SEO permalink slug'ları — 114 sure.
 *
 * @phpstan-type SlugMap array<int, string>
 */
final class SurahSlug
{
    /** @var SlugMap */
    private const SLUGS = [
        1 => 'fatiha',
        2 => 'bakara',
        3 => 'ali-imran',
        4 => 'nisa',
        5 => 'maide',
        6 => 'enam',
        7 => 'araf',
        8 => 'enfal',
        9 => 'tevbe',
        10 => 'yunus',
        11 => 'hud',
        12 => 'yusuf',
        13 => 'rad',
        14 => 'ibrahim',
        15 => 'hicr',
        16 => 'nahl',
        17 => 'isra',
        18 => 'kehf',
        19 => 'meryem',
        20 => 'ta-ha',
        21 => 'enbiya',
        22 => 'hac',
        23 => 'muminun',
        24 => 'nur',
        25 => 'furkan',
        26 => 'suara',
        27 => 'neml',
        28 => 'kasas',
        29 => 'ankebut',
        30 => 'rum',
        31 => 'lokman',
        32 => 'secde',
        33 => 'ahzab',
        34 => 'sebe',
        35 => 'fatir',
        36 => 'yasin',
        37 => 'saffat',
        38 => 'sad',
        39 => 'zumer',
        40 => 'mumin',
        41 => 'fussilet',
        42 => 'sura',
        43 => 'zuhruf',
        44 => 'duhan',
        45 => 'casiye',
        46 => 'ahkaf',
        47 => 'muhammed',
        48 => 'fetih',
        49 => 'hucurat',
        50 => 'kaf',
        51 => 'zariyat',
        52 => 'tur',
        53 => 'necm',
        54 => 'kamer',
        55 => 'rahman',
        56 => 'vakia',
        57 => 'hadid',
        58 => 'mucadele',
        59 => 'hasr',
        60 => 'mumtehine',
        61 => 'saf',
        62 => 'cuma',
        63 => 'munafikun',
        64 => 'tegabun',
        65 => 'talak',
        66 => 'tahrim',
        67 => 'mulk',
        68 => 'kalem',
        69 => 'hakka',
        70 => 'mearic',
        71 => 'nuh',
        72 => 'cin',
        73 => 'muzzemmil',
        74 => 'muddessir',
        75 => 'kiyamet',
        76 => 'insan',
        77 => 'murselat',
        78 => 'nebe',
        79 => 'naziat',
        80 => 'abese',
        81 => 'tekvvir',
        82 => 'infitar',
        83 => 'mutaffifin',
        84 => 'insikak',
        85 => 'buruc',
        86 => 'tarik',
        87 => 'ala',
        88 => 'gasiye',
        89 => 'fecr',
        90 => 'beled',
        91 => 'sems',
        92 => 'leyl',
        93 => 'duha',
        94 => 'insirah',
        95 => 'tin',
        96 => 'alak',
        97 => 'kadr',
        98 => 'beyyine',
        99 => 'zilzal',
        100 => 'adiyat',
        101 => 'karia',
        102 => 'tekasur',
        103 => 'asr',
        104 => 'humeze',
        105 => 'fil',
        106 => 'kureys',
        107 => 'maun',
        108 => 'kevser',
        109 => 'kafirun',
        110 => 'nasr',
        111 => 'tebbet',
        112 => 'ihlas',
        113 => 'felak',
        114 => 'nas',
    ];

    public static function forId(int $id): ?string
    {
        return self::SLUGS[$id] ?? null;
    }

    public static function idForSlug(string $slug): ?int
    {
        $slug = strtolower(trim($slug));
        foreach (self::SLUGS as $id => $value) {
            if ($value === $slug) {
                return $id;
            }
        }

        return null;
    }

    /** @return SlugMap */
    public static function all(): array
    {
        return self::SLUGS;
    }
}
