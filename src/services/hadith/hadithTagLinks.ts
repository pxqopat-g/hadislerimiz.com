import { getTagsForHadith } from '../tagService';
import type { HadithTag } from '../../types/tag';

export interface HadithTagSlugs {
  narratorSlug?: string;
  bookSlug?: string;
  collectionSlug?: string;
}

export async function getTagSlugsForHadiths(
  hadithIds: number[]
): Promise<Map<number, HadithTagSlugs>> {
  const map = new Map<number, HadithTagSlugs>();

  await Promise.all(
    hadithIds.map(async (id) => {
      try {
        const tags = await getTagsForHadith(id);
        map.set(id, slugsFromTags(tags));
      } catch {
        map.set(id, {});
      }
    })
  );

  return map;
}

function slugsFromTags(tags: HadithTag[]): HadithTagSlugs {
  const result: HadithTagSlugs = {};
  for (const tag of tags) {
    if (tag.type === 'narrator' && !result.narratorSlug) {
      result.narratorSlug = tag.slug;
    }
    if (tag.type === 'book' && !result.bookSlug) {
      result.bookSlug = tag.slug;
    }
    if (tag.type === 'collection' && !result.collectionSlug) {
      result.collectionSlug = tag.slug;
    }
  }
  return result;
}

export { getTagsForHadith };
