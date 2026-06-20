export type CitationParseStatus = 'ok' | 'partial' | 'manual';

export interface HadithCitation {
  id: number;
  sort_order: number;
  collection_name: string;
  collection_slug: string;
  book_name: string | null;
  book_slug: string | null;
  bab_numbers: string | null;
  hadith_number: string | null;
  volume: number | null;
  page_start: number | null;
  page_end: number | null;
  raw_segment: string;
  editorial_note: string | null;
  parse_status: CitationParseStatus;
  label: string;
}
