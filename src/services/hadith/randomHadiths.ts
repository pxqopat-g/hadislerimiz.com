import { apiGet, buildQuery } from '../../lib/apiClient';
import type { HadithWithNarrator } from '../../types/api';

export async function getRandomHadiths(
  limit: number = 4,
  options?: { short?: boolean }
): Promise<HadithWithNarrator[]> {
  return apiGet(
    `/hadiths/random${buildQuery({ limit, short: options?.short ? 1 : undefined })}`
  );
}
