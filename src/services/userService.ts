import { apiGet, apiPost, apiPut, apiDelete, buildQuery } from '../lib/apiClient';
import type { ApiUser, HadithWithNarrator, ReadingHistoryItem } from '../types/api';
import type { PrayerSelection } from '../types/prayerTimes';

export async function getHadithStatusBatch(hadithIds: number[]): Promise<{
  favorites: number[];
  history: number[];
}> {
  if (hadithIds.length === 0) {
    return { favorites: [], history: [] };
  }
  const ids = [...new Set(hadithIds)].slice(0, 100).join(',');
  return apiGet(`/user/hadith-status${buildQuery({ ids })}`, true);
}

export async function getFavorites(page = 1, pageSize = 20): Promise<{
  hadiths: HadithWithNarrator[];
  count: number;
}> {
  return apiGet(`/user/favorites${buildQuery({ page, pageSize })}`, true);
}

export async function addFavorite(hadithId: number): Promise<void> {
  await apiPost('/user/favorites', { hadith_id: hadithId }, true);
}

export async function removeFavorite(hadithId: number): Promise<void> {
  await apiDelete(`/user/favorites/${hadithId}`, true);
}

export async function isFavorite(hadithId: number): Promise<boolean> {
  const data = await apiGet<{ is_favorite: boolean }>(`/user/favorites/${hadithId}`, true);
  return data.is_favorite;
}

export async function getReadingHistory(
  page = 1,
  pageSize = 20
): Promise<{ history: ReadingHistoryItem[]; count: number }> {
  return apiGet(`/user/history${buildQuery({ page, pageSize })}`, true);
}

export async function addToHistory(hadithId: number): Promise<void> {
  await apiPost('/user/history', { hadith_id: hadithId }, true);
}

export async function isInHistory(hadithId: number): Promise<boolean> {
  const data = await apiGet<{ read: boolean }>(`/user/history/${hadithId}`, true);
  return data.read;
}

export async function removeFromHistory(hadithId: number): Promise<void> {
  await apiDelete(`/user/history/${hadithId}`, true);
}

export interface UserReadingStats {
  total_hadiths: number;
  unique_read: number;
  read_today: number;
  favorites_count: number;
  by_category: {
    category_id: number;
    name: string;
    total: number;
    read: number;
  }[];
}

export async function getUserStats(): Promise<UserReadingStats> {
  return apiGet('/user/stats', true);
}

export async function updateReadingPreferences(prefs: {
  hadith_resume_prompt_enabled: boolean;
  quran_auto_resume_enabled: boolean;
}): Promise<ApiUser> {
  const data = await apiPut<{ user: ApiUser }>('/user/reading-preferences', prefs, true);
  return data.user;
}

export async function savePrayerPreference(selection: PrayerSelection): Promise<ApiUser> {
  const data = await apiPut<{ user: ApiUser }>(
    '/user/prayer-preference',
    {
      country_id: selection.countryId,
      state_id: selection.stateId,
      city_id: selection.cityId,
      country_name: selection.countryName,
      state_name: selection.stateName,
      city_name: selection.cityName,
    },
    true
  );
  return data.user;
}
