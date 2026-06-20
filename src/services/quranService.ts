import { apiGet, apiPut, buildQuery } from '../lib/apiClient';
import type { QuranTranslation } from '../types/quran';
import type { Surah, Verse } from '../types/api';

const TRANSLATION_STORAGE_KEY = 'hadislerimiz_quran_translation';

export function getStoredTranslationSlug(): string | null {
  try {
    return localStorage.getItem(TRANSLATION_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredTranslationSlug(slug: string): void {
  try {
    localStorage.setItem(TRANSLATION_STORAGE_KEY, slug);
  } catch {
    /* noop */
  }
}

export async function getTranslations(): Promise<QuranTranslation[]> {
  const data = await apiGet<{ translations: QuranTranslation[] }>('/quran/translations');
  return data.translations;
}

export async function getSurahs(): Promise<Surah[]> {
  const data = await apiGet<{ surahs: Surah[] }>('/quran/surahs');
  return data.surahs;
}

export async function getVersesBySurah(surahId: number, translation?: string): Promise<Verse[]> {
  const data = await apiGet<{ verses: Verse[] }>(
    `/quran/surahs/${surahId}/verses${buildQuery({ translation })}`
  );
  return data.verses.map((v) => ({
    ...v,
    translation: (v as Verse & { translation?: string }).translation ?? (v as Verse & { turkish?: string }).turkish ?? '',
  }));
}

export async function getQuranPreference(): Promise<{ slug: string; name: string } | null> {
  try {
    const data = await apiGet<{ preference: { slug: string; name: string } | null }>(
      '/user/quran-preference',
      true
    );
    return data.preference;
  } catch {
    return null;
  }
}

export async function saveQuranPreference(translation: string): Promise<void> {
  await apiPut('/user/quran-preference', { translation }, true);
  setStoredTranslationSlug(translation);
}
