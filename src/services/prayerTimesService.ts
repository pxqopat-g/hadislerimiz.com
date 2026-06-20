import { apiGet } from '../lib/apiClient';
import type { PlaceItem, PrayerSelection, PrayerTimes } from '../types/prayerTimes';

const STORAGE_KEY = 'hadislerimiz_prayer_selection';

function normalizePlaces(data: unknown): PlaceItem[] {
  if (!data) return [];
  const list = Array.isArray(data) ? data : [data];
  return list
    .map((item) => {
      const row = item as Record<string, unknown>;
      const id = Number(row.id ?? row.Id ?? 0);
      const name = String(row.name ?? row.Name ?? row.ilceAdi ?? row.sehirAdi ?? row.ulkeAdi ?? '');
      return id > 0 && name ? { id, name } : null;
    })
    .filter((x): x is PlaceItem => x !== null)
    .sort((a, b) => a.name.localeCompare(b.name, 'tr'));
}

function pickTime(obj: Record<string, unknown>, keys: string[]): string {
  for (const key of keys) {
    const val = obj[key];
    if (typeof val === 'string' && val) {
      return val.slice(0, 5);
    }
  }
  return '--:--';
}

function mapDailyTimes(data: unknown): PrayerTimes[] {
  const row = Array.isArray(data) ? (data[0] as Record<string, unknown>) : (data as Record<string, unknown>);
  if (!row || typeof row !== 'object') {
    throw new Error('Geçersiz vakit verisi');
  }

  return [
    { name: 'İmsak', time: pickTime(row, ['fajr', 'Fajr', 'imsak', 'Imsak']) },
    { name: 'Güneş', time: pickTime(row, ['sunrise', 'Sunrise', 'gunes', 'Gunes']) },
    { name: 'Öğle', time: pickTime(row, ['dhuhr', 'Dhuhr', 'ogle', 'Ogle']) },
    { name: 'İkindi', time: pickTime(row, ['asr', 'Asr', 'ikindi', 'Ikindi']) },
    { name: 'Akşam', time: pickTime(row, ['maghrib', 'Maghrib', 'aksam', 'Aksam']) },
    { name: 'Yatsı', time: pickTime(row, ['isha', 'Isha', 'yatsi', 'Yatsi']) },
  ];
}

export async function getCountries(): Promise<PlaceItem[]> {
  const res = await apiGet<{ data: unknown }>('/prayer-times/countries');
  return normalizePlaces(res.data);
}

export async function getStates(countryId: number): Promise<PlaceItem[]> {
  const res = await apiGet<{ data: unknown }>(`/prayer-times/states/${countryId}`);
  return normalizePlaces(res.data);
}

export async function getCities(stateId: number): Promise<PlaceItem[]> {
  const res = await apiGet<{ data: unknown }>(`/prayer-times/cities/${stateId}`);
  return normalizePlaces(res.data);
}

export async function getPrayerTimes(cityId: number): Promise<PrayerTimes[]> {
  const res = await apiGet<{ data: unknown }>(`/prayer-times/daily/${cityId}`);
  return mapDailyTimes(res.data);
}

export function loadPrayerSelection(): PrayerSelection | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as PrayerSelection) : null;
  } catch {
    return null;
  }
}

export function savePrayerSelection(selection: PrayerSelection): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(selection));
}
