import { apiGet, buildQuery } from '../lib/apiClient';
import type { HadithTag, HadithTagType } from '../types/tag';
import type { HadithWithNarrator } from '../types/api';

export const TAGS_PAGE_SIZE = 20;

export async function getCollections(): Promise<HadithTag[]> {
  const data = await apiGet<{ tags: HadithTag[] }>('/tags?type=collection');
  return data.tags;
}

export async function getTopTags(
  type: 'narrator' | 'collection',
  limit: number = 5
): Promise<HadithTag[]> {
  const data = await apiGet<{ tags: HadithTag[] }>(
    `/tags/top${buildQuery({ type, limit })}`
  );
  return data.tags;
}

export async function getCollectionBySlug(slug: string): Promise<HadithTag | null> {
  try {
    const data = await apiGet<{ tag: HadithTag }>(`/tags/${slug}?type=collection`);
    return data.tag;
  } catch {
    return null;
  }
}

export async function getBooksForCollection(collectionId: number): Promise<HadithTag[]> {
  const data = await apiGet<{ tags: HadithTag[] }>(`/tags/parent/${collectionId}/children`);
  return data.tags;
}

export async function getBookBySlug(slug: string): Promise<HadithTag | null> {
  try {
    const data = await apiGet<{ tag: HadithTag }>(`/tags/${slug}?type=book`);
    return data.tag;
  } catch {
    return null;
  }
}

export async function getTagBySlug(slug: string, type?: HadithTagType): Promise<HadithTag | null> {
  try {
    const data = await apiGet<{ tag: HadithTag }>(
      `/tags/${slug}${type ? buildQuery({ type }) : ''}`
    );
    return data.tag;
  } catch {
    return null;
  }
}

export async function getNarrators(
  search: string = '',
  letter: string = '',
  options?: { meta?: boolean }
): Promise<HadithTag[]> {
  const data = await apiGet<{ tags: HadithTag[]; available_letters?: string[] }>(
    `/tags${buildQuery({ type: 'narrator', search, letter, meta: options?.meta ? 1 : undefined })}`
  );
  if (options?.meta && data.available_letters) {
    narratorsMetaCache.letters = data.available_letters;
  }
  return data.tags;
}

const narratorsMetaCache: { letters?: string[] } = {};

export function getCachedNarratorLetters(): string[] | undefined {
  return narratorsMetaCache.letters;
}

export async function getNarratorBySlug(slug: string): Promise<HadithTag | null> {
  return getTagBySlug(slug, 'narrator');
}

export async function getHadithsByTag(
  tagId: number,
  page: number = 1,
  pageSize: number = 10
): Promise<{ hadiths: HadithWithNarrator[]; count: number }> {
  return apiGet(`/tags/${tagId}/hadiths${buildQuery({ page, pageSize })}`);
}

export async function getTagsForHadith(hadithId: number): Promise<HadithTag[]> {
  const data = await apiGet<{ tags: HadithTag[] }>(`/hadiths/${hadithId}/tags`);
  return data.tags;
}

export async function getTagById(id: number, type?: HadithTagType): Promise<HadithTag | null> {
  const data = await apiGet<{ tags: HadithTag[] }>(
    `/tags${buildQuery({ type })}`
  );
  return data.tags.find((t) => t.id === id) ?? null;
}
