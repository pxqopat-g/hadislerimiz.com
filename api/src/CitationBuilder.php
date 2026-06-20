<?php

declare(strict_types=1);

namespace App;

/**
 * Kaynak metnini parse edip tag ID'leriyle birleştirir.
 */
final class CitationBuilder
{
    public function __construct(
        private readonly SourceParser $parser,
        private readonly TagIndex $tagIndex,
    ) {
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function buildFromSource(string $sourceRaw, int $hadithId): array
    {
        $parsed = $this->parser->parse($sourceRaw);
        $rows = [];
        $sort = 0;

        foreach ($parsed as $item) {
            $sort++;
            $collectionId = $item['collection_name'] !== ''
                ? $this->tagIndex->resolveCollectionId($item['collection_name'])
                : null;

            if ($collectionId === null && $item['parse_status'] !== 'manual') {
                $item['parse_status'] = 'manual';
            }

            $bookId = null;
            if ($collectionId !== null && $item['book_name'] !== null) {
                $bookId = $this->tagIndex->resolveBookId($collectionId, $item['book_name']);
                if ($bookId === null && $item['parse_status'] === 'ok') {
                    $item['parse_status'] = 'partial';
                }
            }

            $status = $item['parse_status'];
            if ($collectionId === null) {
                $status = 'manual';
            }

            $rows[] = [
                'hadith_id' => $hadithId,
                'sort_order' => $sort,
                'collection_tag_id' => $collectionId,
                'book_tag_id' => $bookId,
                'bab_numbers' => $item['bab_numbers'],
                'hadith_number' => $item['hadith_number'],
                'volume' => $item['volume'],
                'page_start' => $item['page_start'],
                'page_end' => $item['page_end'],
                'raw_segment' => $item['raw_segment'],
                'editorial_note' => $item['editorial_note'],
                'parse_status' => $status,
                'collection_name' => $item['collection_name'] !== '' ? $item['collection_name'] : null,
                'book_name' => $item['book_name'],
            ];
        }

        return $rows;
    }
}
