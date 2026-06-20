import { apiGet, apiPost, buildQuery } from '../lib/apiClient';
import type { FavoriteVerse, QuranUserStats, VerseState } from '../types/quran';

export async function getVerseStatesForSurah(
  surahId: number
): Promise<Record<number, VerseState>> {
  const data = await apiGet<{
    states: Record<number, { is_favorite: boolean; is_read: boolean; is_memorized: boolean }>;
  }>(`/user/quran/surahs/${surahId}/states`, true);

  const mapped: Record<number, VerseState> = {};
  for (const [id, s] of Object.entries(data.states)) {
    mapped[Number(id)] = {
      isFavorite: s.is_favorite,
      isRead: s.is_read,
      isMemorized: s.is_memorized,
    };
  }
  return mapped;
}

export async function toggleVerseFavorite(verseId: number): Promise<boolean> {
  const data = await apiPost<{ is_favorite: boolean }>(
    `/user/quran/favorites/${verseId}`,
    {},
    true
  );
  return data.is_favorite;
}

export async function toggleVerseRead(verseId: number): Promise<boolean> {
  const data = await apiPost<{ is_read: boolean }>(`/user/quran/read/${verseId}`, {}, true);
  return data.is_read;
}

export async function toggleVerseMemorized(verseId: number): Promise<boolean> {
  const data = await apiPost<{ is_memorized: boolean }>(
    `/user/quran/memorized/${verseId}`,
    {},
    true
  );
  return data.is_memorized;
}

export async function getFavoriteVerses(
  page = 1,
  pageSize = 20
): Promise<{ verses: FavoriteVerse[]; count: number }> {
  return apiGet(`/user/quran/favorites${buildQuery({ page, pageSize })}`, true);
}

export async function getQuranUserStats(): Promise<QuranUserStats> {
  return apiGet<QuranUserStats>('/user/quran/stats', true);
}

export async function startKhatm(): Promise<void> {
  await apiPost('/user/quran/khatm/start', {}, true);
}

export async function cancelKhatm(): Promise<void> {
  await apiPost('/user/quran/khatm/cancel', {}, true);
}
