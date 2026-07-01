import { formatNarrator } from './narratorUtils';

export interface HadithSeoFields {
  id: number;
  narrator?: string;
  narrator_honorific?: string | null;
  content?: string;
  category_name?: string | null;
}

/** Breadcrumb ve ItemList ogeleri icin bos olmayan gorunen ad. */
export function hadithListItemName(hadith: HadithSeoFields, maxLen = 100): string {
  const narrator = formatNarrator(hadith.narrator ?? '', hadith.narrator_honorific);
  if (narrator.trim()) return narrator;

  const content = (hadith.content ?? '').trim();
  if (content) {
    return content.length > maxLen ? `${content.slice(0, maxLen)}…` : content;
  }

  const category = (hadith.category_name ?? '').trim();
  if (category) return category;

  return `Hadis #${hadith.id}`;
}

/** Sayfa basligi ve Article headline icin. */
export function hadithPageTitle(hadith: HadithSeoFields): string {
  const narrator = formatNarrator(hadith.narrator ?? '', hadith.narrator_honorific);
  if (narrator.trim()) return `${narrator} - Hadis`;
  return `${hadithListItemName(hadith, 80)} - Hadis`;
}
