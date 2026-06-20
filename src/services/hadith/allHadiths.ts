import { apiGet, buildQuery } from '../../lib/apiClient';
import type { HadithWithNarrator } from '../../types/api';

export async function getAllHadiths(page: number = 1, pageSize: number = 10): Promise<{
  hadiths: HadithWithNarrator[];
  count: number;
}> {
  return apiGet(`/hadiths${buildQuery({ page, pageSize })}`);
}
