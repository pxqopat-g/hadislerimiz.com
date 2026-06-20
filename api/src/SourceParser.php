<?php

declare(strict_types=1);

namespace App;

/**
 * muhaddis.org kaynak dizilerini yapılandırılmış atıflara dönüştürür.
 *
 * @phpstan-type ParsedCitation array{
 *   collection_name: string,
 *   book_name: string|null,
 *   bab_numbers: string|null,
 *   hadith_number: string|null,
 *   volume: int|null,
 *   page_start: int|null,
 *   page_end: int|null,
 *   raw_segment: string,
 *   editorial_note: string|null,
 *   parse_status: 'ok'|'partial'|'manual'
 * }
 */
final class SourceParser
{
    /** @var list<array{name: string, aliases: list<string>}> */
    private const COLLECTIONS = [
        ['name' => 'Buhari', 'aliases' => ['Buhari', 'Sahih-i Buhari']],
        ['name' => 'Müslim', 'aliases' => ['Müslim', 'Muslim', 'Müslim\'']],
        ['name' => 'Ebu Davud', 'aliases' => ['Ebu Davud', 'Abu Davud']],
        ['name' => 'Nesai', 'aliases' => ['Nesai', 'Nesai\'']],
        ['name' => 'Tirmizi', 'aliases' => ['Tirmizi', 'Tirmidhi']],
        ['name' => 'İbn Mace', 'aliases' => ['İbn Mace', 'Ibnu Mace', 'İbnu Mace', 'Ibn Mace', 'İbnu Maice', 'Ibnu Maice']],
        ['name' => 'Muvatta', 'aliases' => ['Muvatta', 'Muvatta\'']],
        ['name' => 'Rezin', 'aliases' => ['Rezin']],
        ['name' => 'Darimi', 'aliases' => ['Darimi']],
        ['name' => 'Ahmed İbn Hanbel', 'aliases' => ['Ahmed İbn Hanbel', 'Ahmed ibni Hanbel']],
    ];

    /**
     * @return list<ParsedCitation>
     */
    public function parse(string $sourceRaw): array
    {
        $sourceRaw = trim($sourceRaw);
        if ($sourceRaw === '') {
            return [];
        }

        $segments = $this->splitSegments($sourceRaw);
        $citations = [];

        foreach ($segments as $segment) {
            foreach ($this->parseSegment($segment) as $citation) {
                $citations[] = $citation;
            }
        }

        return $citations;
    }

    /**
     * @return list<string>
     */
    public function splitSegments(string $sourceRaw): array
    {
        $segments = [];
        $buffer = '';
        $depth = 0;

        $length = mb_strlen($sourceRaw);
        for ($i = 0; $i < $length; $i++) {
            $ch = mb_substr($sourceRaw, $i, 1);

            if ($ch === '(' || $ch === '[') {
                $depth++;
            } elseif ($ch === ')' || $ch === ']') {
                $depth = max(0, $depth - 1);
            }

            if ($ch === ';' && $depth === 0) {
                $part = trim($buffer);
                if ($part !== '') {
                    $segments[] = $part;
                }
                $buffer = '';
                continue;
            }

            $buffer .= $ch;
        }

        $part = trim($buffer);
        if ($part !== '') {
            $segments[] = $part;
        }

        return $segments;
    }

    /**
     * @return list<ParsedCitation>
     */
    private function parseSegment(string $segment): array
    {
        $collection = $this->matchCollection($segment);
        if ($collection === null) {
            return [$this->manualCitation($segment)];
        }

        $rest = trim(mb_substr($segment, mb_strlen($collection)));
        $rest = ltrim($rest, ', ');

        if ($this->isRezinOnly($rest)) {
            return [[
                'collection_name' => $collection,
                'book_name' => null,
                'bab_numbers' => null,
                'hadith_number' => null,
                'volume' => null,
                'page_start' => null,
                'page_end' => null,
                'raw_segment' => $segment,
                'editorial_note' => $rest !== '' ? $rest : null,
                'parse_status' => 'partial',
            ]];
        }

        if (str_starts_with($rest, '[')) {
            return $this->parseBracketSegment($collection, $rest, $segment);
        }

        return $this->parseStandardSegment($collection, $rest, $segment);
    }

    /**
     * @return list<ParsedCitation>
     */
    private function parseBracketSegment(string $collection, string $rest, string $segment): array
    {
        if (!preg_match('/^\[(.+)\]\s*(.*)$/us', $rest, $matches)) {
            return [$this->manualCitation($segment, 'partial')];
        }

        $inside = trim($matches[1]);
        $after = trim($matches[2]);
        $editorialNote = $inside;
        $citations = [];

        if (preg_match('/\(([^)]+)\)/u', $inside, $inner)) {
            $editorialNote = trim(str_replace($inner[0], '', $inside));
            $innerBody = trim($inner[1]);
            foreach ($this->parseInnerBookList($collection, $innerBody, $segment) as $citation) {
                $citation['editorial_note'] = $editorialNote !== '' ? $editorialNote : null;
                $citations[] = $citation;
            }
        } else {
            $citations[] = [
                'collection_name' => $collection,
                'book_name' => null,
                'bab_numbers' => null,
                'hadith_number' => null,
                'volume' => null,
                'page_start' => null,
                'page_end' => null,
                'raw_segment' => $segment,
                'editorial_note' => $editorialNote,
                'parse_status' => 'partial',
            ];
        }

        if ($after !== '') {
            foreach ($this->parseStandardSegment($collection, $after, $segment) as $citation) {
                $citations[] = $citation;
            }
        }

        return $citations !== [] ? $citations : [$this->manualCitation($segment, 'partial')];
    }

    /**
     * @return list<ParsedCitation>
     */
    private function parseStandardSegment(string $collection, string $rest, string $segment): array
    {
        $editorialNotes = [];
        $rest = preg_replace_callback(
            '/\((?:hadisi\s+talik[^)]*|[^)]*\.\.\.[^)]*)\)/iu',
            static function (array $m) use (&$editorialNotes): string {
                $editorialNotes[] = trim($m[0], '()');
                return '';
            },
            $rest
        ) ?? $rest;

        $rest = trim(preg_replace('/,\s*,/u', ',', $rest) ?? $rest);
        if ($rest === '') {
            return [[
                'collection_name' => $collection,
                'book_name' => null,
                'bab_numbers' => null,
                'hadith_number' => null,
                'volume' => null,
                'page_start' => null,
                'page_end' => null,
                'raw_segment' => $segment,
                'editorial_note' => $editorialNotes !== [] ? implode('; ', $editorialNotes) : null,
                'parse_status' => 'partial',
            ]];
        }

        [$body, $ref] = $this->extractTrailingReference($rest);
        $books = $this->parseBookList($body);
        $status = $ref['partial'] || $editorialNotes !== [] ? 'partial' : 'ok';

        if ($books === []) {
            return [[
                'collection_name' => $collection,
                'book_name' => null,
                'bab_numbers' => null,
                'hadith_number' => $ref['hadith_number'],
                'volume' => $ref['volume'],
                'page_start' => $ref['page_start'],
                'page_end' => $ref['page_end'],
                'raw_segment' => $segment,
                'editorial_note' => $editorialNotes !== [] ? implode('; ', $editorialNotes) : null,
                'parse_status' => 'partial',
            ]];
        }

        $citations = [];
        foreach ($books as $index => $book) {
            $citations[] = [
                'collection_name' => $collection,
                'book_name' => $book['name'],
                'bab_numbers' => $book['bab'],
                'hadith_number' => $index === count($books) - 1 ? $ref['hadith_number'] : null,
                'volume' => $index === count($books) - 1 ? $ref['volume'] : null,
                'page_start' => $index === count($books) - 1 ? $ref['page_start'] : null,
                'page_end' => $index === count($books) - 1 ? $ref['page_end'] : null,
                'raw_segment' => $segment,
                'editorial_note' => $index === 0 && $editorialNotes !== []
                    ? implode('; ', $editorialNotes)
                    : null,
                'parse_status' => $status,
            ];
        }

        return $citations;
    }

    /**
     * @return list<ParsedCitation>
     */
    private function parseInnerBookList(string $collection, string $innerBody, string $segment): array
    {
        $books = $this->parseBookList($innerBody);
        if ($books === []) {
            return [[
                'collection_name' => $collection,
                'book_name' => null,
                'bab_numbers' => null,
                'hadith_number' => null,
                'volume' => null,
                'page_start' => null,
                'page_end' => null,
                'raw_segment' => $segment,
                'editorial_note' => null,
                'parse_status' => 'partial',
            ]];
        }

        $citations = [];
        foreach ($books as $book) {
            $citations[] = [
                'collection_name' => $collection,
                'book_name' => $book['name'],
                'bab_numbers' => $book['bab'],
                'hadith_number' => null,
                'volume' => null,
                'page_start' => null,
                'page_end' => null,
                'raw_segment' => $segment,
                'editorial_note' => null,
                'parse_status' => 'ok',
            ];
        }

        return $citations;
    }

    /**
     * @return list<array{name: string, bab: string}>
     */
    private function parseBookList(string $body): array
    {
        $body = trim($body, " .\t");
        if ($body === '') {
            return [];
        }

        $parts = array_values(array_filter(array_map('trim', explode(',', $body)), static fn (string $p) => $p !== ''));
        $books = [];
        $currentName = null;
        $currentBabs = [];

        foreach ($parts as $part) {
            if (preg_match('/^([\d\s,\-]+)$/u', $part) && $currentName !== null) {
                $currentBabs[] = trim($part);
                continue;
            }

            if (preg_match('/^([\p{L}][\p{L}\s\'’\.\-]*?)\s+([\d\s,\.\-]+)$/u', $part, $matches)) {
                if ($currentName !== null) {
                    $books[] = [
                        'name' => $currentName,
                        'bab' => implode(', ', $currentBabs),
                    ];
                }
                $currentName = trim($matches[1]);
                $currentBabs = [trim($matches[2])];
                continue;
            }

            if (preg_match('/^[\p{L}]/u', $part)) {
                if ($currentName !== null) {
                    $books[] = [
                        'name' => $currentName,
                        'bab' => implode(', ', array_filter($currentBabs)),
                    ];
                }
                $currentName = $part;
                $currentBabs = [];
            }
        }

        if ($currentName !== null) {
            $books[] = [
                'name' => $currentName,
                'bab' => implode(', ', array_filter($currentBabs)),
            ];
        }

        return array_values(array_filter($books, static fn (array $b) => $b['name'] !== ''));
    }

    /**
     * @return array{0: string, 1: array{hadith_number: string|null, volume: int|null, page_start: int|null, page_end: int|null, partial: bool}}
     */
    private function extractTrailingReference(string $rest): array
    {
        $partial = false;
        $hadithNumber = null;
        $volume = null;
        $pageStart = null;
        $pageEnd = null;

        if (preg_match('/\(([^)]+)\)\s*$/u', $rest, $matches)) {
            $inner = trim($matches[1]);
            $rest = trim(mb_substr($rest, 0, mb_strlen($rest) - mb_strlen($matches[0])));

            if (str_contains($inner, '...')) {
                $partial = true;
            }

            if (preg_match('/^(\d+)\s*,\s*(\d+)\s*-\s*(\d+)$/u', $inner, $m)) {
                $volume = (int) $m[1];
                $pageStart = (int) $m[2];
                $pageEnd = (int) $m[3];
            } elseif (preg_match('/^(\d+)\s*,\s*(\d+)$/u', $inner, $m)) {
                $volume = (int) $m[1];
                $pageStart = (int) $m[2];
            } elseif (preg_match('/^(\d+)\s*-\s*(\d+)$/u', $inner, $m)) {
                $hadithNumber = $m[1] . '-' . $m[2];
            } elseif (preg_match('/^(\d+(?:\s*,\s*\d+)*)$/u', $inner, $m)) {
                $hadithNumber = preg_replace('/\s+/u', '', $m[1]) ?? $m[1];
            } else {
                $partial = true;
            }
        }

        $rest = rtrim($rest, ', ');

        return [$rest, [
            'hadith_number' => $hadithNumber,
            'volume' => $volume,
            'page_start' => $pageStart,
            'page_end' => $pageEnd,
            'partial' => $partial,
        ]];
    }

    private function matchCollection(string $segment): ?string
    {
        foreach (self::COLLECTIONS as $collection) {
            foreach ($collection['aliases'] as $alias) {
                if (mb_stripos($segment, $alias) === 0) {
                    return $collection['name'];
                }
            }
        }

        return null;
    }

    private function isRezinOnly(string $rest): bool
    {
        return preg_match('/(?:merhum\s+tahric|tahric\s+etmi)/iu', $rest) === 1;
    }

    /**
     * @return ParsedCitation
     */
    private function manualCitation(string $segment, string $status = 'manual'): array
    {
        return [
            'collection_name' => '',
            'book_name' => null,
            'bab_numbers' => null,
            'hadith_number' => null,
            'volume' => null,
            'page_start' => null,
            'page_end' => null,
            'raw_segment' => $segment,
            'editorial_note' => null,
            'parse_status' => $status,
        ];
    }
}
