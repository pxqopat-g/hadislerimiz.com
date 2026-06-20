/**
 * Hadis detay URL'lerini anahtar kelimeli slug ile uretir.
 *
 * Slug API tarafindan (`hadith.slug`) doner. Slug yoksa eski ID-only bicime
 * duser; boylece eski linkler ve onbellekli veriler bozulmaz.
 */

interface HadithLike {
  id: number;
  slug?: string | null;
}

export function hadithPath(hadith: HadithLike): string {
  return hadithPathParts(hadith.id, hadith.slug);
}

export function hadithPathParts(id: number, slug?: string | null): string {
  return slug ? `/hadisler/${id}/${slug}` : `/hadisler/${id}`;
}
