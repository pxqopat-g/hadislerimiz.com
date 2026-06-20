import { apiGet, buildQuery } from '../lib/apiClient';
import type { ReligiousDate } from '../types/api';

export async function getReligiousDates(year?: number): Promise<ReligiousDate[]> {
  const data = await apiGet<{ dates: ReligiousDate[] }>(
    `/religious-dates${year ? buildQuery({ year }) : ''}`
  );
  return data.dates;
}

export async function getAvailableYears(): Promise<number[]> {
  const data = await apiGet<{ years: number[] }>('/religious-dates/years');
  return data.years;
}

export function getIcalFeedUrl(year: number): string {
  const base = import.meta.env.VITE_API_URL ?? '/api';
  return `${base}/religious-dates/feed.ics?year=${year}`;
}

export async function getTodayReligiousEvents(date?: string): Promise<{
  date: string;
  events: ReligiousDate[];
}> {
  return apiGet(`/religious-dates/today${date ? buildQuery({ date }) : ''}`);
}
