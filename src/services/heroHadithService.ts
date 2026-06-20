import { apiGet } from '../lib/apiClient';
import type { HadithWithNarrator } from '../types/api';

export interface HeroVerseItem {
  content_type: 'verse';
  display_text: string;
  arabic_text?: string;
  translation_text?: string | null;
  href: string;
  surah_id: number;
  surah_slug?: string;
  surah_name: string;
  verse_number: number;
  verse_id: number;
  label: string;
}

export interface HeroHadithItem {
  content_type: 'hadith';
  display_text: string;
  href: string;
  label: string;
  hadith: HadithWithNarrator;
}

export type HeroContent = HeroVerseItem | HeroHadithItem;

export async function getRandomHeroContent(): Promise<HeroContent> {
  const data = await apiGet<{ item: HeroContent }>('/hero-hadith/random');
  return data.item;
}

/** @deprecated use getRandomHeroContent */
export async function getRandomHeroHadith(): Promise<HadithWithNarrator> {
  const item = await getRandomHeroContent();
  if (item.content_type === 'hadith') {
    return item.hadith;
  }
  throw new Error('Hero item is not a hadith');
}
