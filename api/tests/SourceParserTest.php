<?php

declare(strict_types=1);

/**
 * SourceParser birim testleri.
 * Kullanım: php api/tests/SourceParserTest.php
 */

require dirname(__DIR__) . '/vendor/autoload.php';

use App\SourceParser;

$parser = new SourceParser();
$failed = 0;

function assert_true(bool $cond, string $message): void
{
    global $failed;
    if (!$cond) {
        echo "FAIL: $message\n";
        $failed++;
    }
}

function assert_count(int $expected, array $items, string $message): void
{
    assert_true(count($items) === $expected, "$message (beklenen $expected, bulunan " . count($items) . ')');
}

// id 192
$citations = $parser->parse(
    'Buhari, Büyu 26; Müslim, Müsakat 13 (1607); Ebu Davud, Büyu 6, (3335); Nesai, Büyu 5. (7, 246)'
);
assert_count(4, $citations, '192: dört kaynak');
assert_true($citations[0]['collection_name'] === 'Buhari' && $citations[0]['book_name'] === 'Büyu', '192 Buhari Büyu');
assert_true($citations[1]['hadith_number'] === '1607', '192 Müslim hadis no');
assert_true($citations[3]['volume'] === 7 && $citations[3]['page_start'] === 246, '192 Nesai cilt-sayfa');

// id 2679 bracket editorial
$citations = $parser->parse(
    'Nesai, Kıble 19, (2, 72); Buhari, [bu mavnada bir rivayette bulunmuştur, (Salat, 16, Libas 12)]; Müslim, Libas 23, (2075)'
);
assert_true(count($citations) >= 4, '2679: en az dört atıf');
$hasSalat = false;
$hasLibasBuhari = false;
foreach ($citations as $c) {
    if ($c['collection_name'] === 'Buhari' && $c['book_name'] === 'Salat') {
        $hasSalat = true;
    }
    if ($c['collection_name'] === 'Buhari' && $c['book_name'] === 'Libas') {
        $hasLibasBuhari = true;
    }
}
assert_true($hasSalat && $hasLibasBuhari, '2679 Buhari Salat/Libas ayrıştırıldı');

// id 4 talik note
$citations = $parser->parse('Buhari, (hadisi talik olarak kaydeder), İman 31; Nesai, İman 10, (8, 105)');
assert_true($citations[0]['collection_name'] === 'Buhari', '4 Buhari');
assert_true($citations[0]['book_name'] === 'İman', '4 İman kitabı');
assert_true($citations[0]['editorial_note'] !== null, '4 editoryal not');

// Rezin
$citations = $parser->parse('Rezin merhum tahric etmiştir');
assert_count(1, $citations, 'Rezin tek segment');
assert_true($citations[0]['collection_name'] === 'Rezin', 'Rezin koleksiyon');
assert_true($citations[0]['parse_status'] === 'partial', 'Rezin partial');

// segment split with nested parens
$segments = $parser->splitSegments('A, X 1 (1, 2); B, Y 2 (3)');
assert_count(2, $segments, 'segment ayırma');

if ($failed === 0) {
    echo "Tüm testler geçti.\n";
    exit(0);
}

echo "$failed test başarısız.\n";
exit(1);
