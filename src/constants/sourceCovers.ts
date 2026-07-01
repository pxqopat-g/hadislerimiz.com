/** Kütüb-i Sitte koleksiyon sırası (normalize edilmiş anahtar). */
export const KUTUB_I_SITTE_ORDER = [
  'buhari',
  'muslim',
  'ebu-davud',
  'tirmizi',
  'nesai',
  'ibn-mace',
] as const;

const SLUG_ALIASES: Record<string, string> = {
  buhari: 'buhari',
  'sahih-i-buhari': 'buhari',
  'sahih-buhari': 'buhari',
  muslim: 'muslim',
  'müslim': 'muslim',
  'sahih-i-muslim': 'muslim',
  'sahih-muslim': 'muslim',
  'ebu-davud': 'ebu-davud',
  'abudavud': 'ebu-davud',
  tirmizi: 'tirmizi',
  'sunen-i-tirmizi': 'tirmizi',
  nesai: 'nesai',
  'sunen-i-nesai': 'nesai',
  'ibn-mace': 'ibn-mace',
  'ibnu-mace': 'ibn-mace',
};

export const SOURCE_COVER_BY_KEY: Record<string, string> = {
  buhari: '/pictures/sources/sahih-buhari.webp',
  muslim: '/pictures/sources/sahih-muslim.webp',
  'ebu-davud': '/pictures/sources/sunen-ebu-davud.webp',
  tirmizi: '/pictures/sources/sunen-tirmizi.webp',
  nesai: '/pictures/sources/sunen-nesai.webp',
  'ibn-mace': '/pictures/sources/sunen-ibn-mace.webp',
};

const NAME_PATTERNS: Array<{ pattern: RegExp; key: string }> = [
  { pattern: /buhari/i, key: 'buhari' },
  { pattern: /müslim|muslim/i, key: 'muslim' },
  { pattern: /ebu\s*davud/i, key: 'ebu-davud' },
  { pattern: /tirmizi|tirmidhi/i, key: 'tirmizi' },
  { pattern: /nesai/i, key: 'nesai' },
  { pattern: /ibn\s*mace|ibnu\s*mace/i, key: 'ibn-mace' },
];

function normalizeSlug(slug: string): string {
  const lower = slug.trim().toLowerCase();
  return SLUG_ALIASES[lower] ?? lower;
}

function resolveCoverKey(slug: string, name?: string): string | null {
  const fromSlug = normalizeSlug(slug);
  if (SOURCE_COVER_BY_KEY[fromSlug]) return fromSlug;

  if (name) {
    for (const { pattern, key } of NAME_PATTERNS) {
      if (pattern.test(name)) return key;
    }
  }

  return null;
}

export function getSourceCover(slug: string, name?: string): string | null {
  const key = resolveCoverKey(slug, name);
  return key ? SOURCE_COVER_BY_KEY[key] ?? null : null;
}

export function getKutubOrderIndex(slug: string, name?: string): number {
  const key = resolveCoverKey(slug, name);
  if (!key) return Number.MAX_SAFE_INTEGER;
  const idx = KUTUB_I_SITTE_ORDER.indexOf(key as (typeof KUTUB_I_SITTE_ORDER)[number]);
  return idx === -1 ? Number.MAX_SAFE_INTEGER : idx;
}

export function sortCollectionsByKutub<T extends { slug: string; name: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const orderDiff = getKutubOrderIndex(a.slug, a.name) - getKutubOrderIndex(b.slug, b.name);
    if (orderDiff !== 0) return orderDiff;
    return a.name.localeCompare(b.name, 'tr');
  });
}
