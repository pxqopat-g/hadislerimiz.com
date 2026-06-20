export interface Verse {
  id?: number;
  number: number;
  arabic: string;
  translation: string;
}

export interface Surah {
  id: number;
  name: string;
  arabicName: string;
  verseCount: number;
  slug: string;
  verses?: Verse[];
}

export interface QuranTranslation {
  id: number;
  slug: string;
  name: string;
  translator: string;
  language: string;
  is_default: boolean;
  sort_order: number;
}

export interface VerseState {
  isFavorite: boolean;
  isRead: boolean;
  isMemorized: boolean;
}

export interface FavoriteVerse {
  id: number;
  surah_id: number;
  surah_name: string;
  number: number;
  arabic: string;
  translation: string;
  favorited_at: string;
}

export interface QuranUserStats {
  total_verses: number;
  read_count: number;
  memorized_count: number;
  favorites_count: number;
  read_percent: number;
  memorized_percent: number;
  completed_khatm_count: number;
  active_khatm: { id: number; started_at: string; verses_read_count: number } | null;
  by_surah: {
    id: number;
    name: string;
    verse_count: number;
    read_count: number;
    memorized_count: number;
  }[];
}
