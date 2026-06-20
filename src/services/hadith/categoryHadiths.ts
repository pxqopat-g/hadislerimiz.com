import { apiGet, buildQuery } from '../../lib/apiClient';
import type { HadithWithNarrator } from '../../types/api';
import type { HadithTagSlugs } from './hadithTagLinks';

export interface CategorySummary {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
}

export async function getHadithsByCategorySlug(
  slug: string,
  page: number = 1,
  pageSize: number = 10
): Promise<{
  hadiths: HadithWithNarrator[];
  count: number;
  category?: CategorySummary | null;
}> {
  return apiGet(`/hadiths/category/slug/${encodeURIComponent(slug)}${buildQuery({ page, pageSize })}`);
}

export async function getHadithsByCategory(
  categoryId: number,
  page: number = 1,
  pageSize: number = 10
): Promise<{
  hadiths: HadithWithNarrator[];
  count: number;
  category?: CategorySummary | null;
}> {
  return apiGet(`/hadiths/category/${categoryId}${buildQuery({ page, pageSize })}`);
}

export interface HadithNavigation {
  prev_id: number | null;
  next_id: number | null;
  position: number;
  total: number;
}

export async function getHadithById(
  id: number,
  options?: { include?: Array<'navigation' | 'tags' | 'related'> }
): Promise<{
  hadith: HadithWithNarrator;
  citations?: HadithWithNarrator['citations'];
  navigation?: HadithNavigation;
  tag_slugs?: HadithTagSlugs;
  related?: HadithWithNarrator[];
} | null> {
  try {
    const include = options?.include?.join(',');
    const data = await apiGet<{
      hadith: HadithWithNarrator;
      citations?: HadithWithNarrator['citations'];
      navigation?: HadithNavigation;
      tag_slugs?: HadithTagSlugs;
      related?: HadithWithNarrator[];
    }>(`/hadiths/${id}${buildQuery({ include })}`);

    return {
      ...data,
      hadith: {
        ...data.hadith,
        citations: data.citations ?? data.hadith.citations,
      },
    };
  } catch {
    return null;
  }
}

export async function getHadithNavigation(id: number): Promise<HadithNavigation | null> {
  try {
    return await apiGet<HadithNavigation>(`/hadiths/${id}/navigation`);
  } catch {
    return null;
  }
}
