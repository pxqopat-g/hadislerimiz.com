import { apiGet, buildQuery } from '../../lib/apiClient';
import type { HadithWithNarrator } from '../../types/api';

export async function searchHadiths(
  query: string,
  page: number = 1,
  pageSize: number = 10
): Promise<{
  hadiths: HadithWithNarrator[];
  count: number;
}> {
  if (!query.trim()) {
    return { hadiths: [], count: 0 };
  }

  return apiGet(`/hadiths/search${buildQuery({ q: query.trim(), page, pageSize })}`);
}
