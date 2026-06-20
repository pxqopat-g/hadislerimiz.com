export type HadithTagType = 'collection' | 'book' | 'narrator';

export interface HadithTag {
  id: number;
  name: string;
  slug: string;
  type: HadithTagType;
  parent_id: number | null;
  hadith_count: number;
  description: string | null;
  era: string | null;
  created_at?: string;
}

export interface HadithTagLink {
  hadith_id: number;
  tag_id: number;
  is_primary: boolean;
}

export interface CollectionWithBooks extends HadithTag {
  books: HadithTag[];
}
