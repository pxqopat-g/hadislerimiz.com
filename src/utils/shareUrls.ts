import { siteConfig } from '../constants/siteConfig';
import { quranSurahPath } from './surahSlugs';

export type SharePlatform = 'x' | 'facebook' | 'whatsapp' | 'telegram' | 'copy';

export interface ShareTarget {
  id: SharePlatform;
  label: string;
}

export const SHARE_TARGETS: ShareTarget[] = [
  { id: 'x', label: 'X (Twitter)' },
  { id: 'facebook', label: 'Facebook' },
  { id: 'whatsapp', label: 'WhatsApp' },
  { id: 'telegram', label: 'Telegram' },
  { id: 'copy', label: 'Bağlantıyı kopyala' },
];

export function buildHadithShareUrl(hadithId: number): string {
  return `${siteConfig.siteUrl}/hadisler/${hadithId}`;
}

export function buildVerseShareUrl(surahId: number, verseNumber: number): string {
  return `${siteConfig.siteUrl}${quranSurahPath(surahId, verseNumber)}`;
}

export function buildBlogShareUrl(slug: string): string {
  return `${siteConfig.siteUrl}/blog/${encodeURIComponent(slug)}`;
}

export function buildShareText(hadithId: number, excerpt?: string): string {
  const url = buildHadithShareUrl(hadithId);
  if (excerpt) {
    const trimmed = excerpt.length > 120 ? `${excerpt.slice(0, 117)}...` : excerpt;
    return `"${trimmed}" — ${url}`;
  }
  return `Hadislerimiz.com — ${url}`;
}

export function buildVerseShareText(
  surahName: string,
  verseNumber: number,
  surahId: number,
  excerpt?: string
): string {
  const url = buildVerseShareUrl(surahId, verseNumber);
  const label = `${surahName} Suresi, ${verseNumber}. Ayet`;
  if (excerpt) {
    const trimmed = excerpt.length > 120 ? `${excerpt.slice(0, 117)}...` : excerpt;
    return `${label}: "${trimmed}" — ${url}`;
  }
  return `${label} — ${url}`;
}

export function buildBlogShareText(title: string, slug: string, excerpt?: string): string {
  const url = buildBlogShareUrl(slug);
  if (excerpt) {
    const trimmed = excerpt.length > 120 ? `${excerpt.slice(0, 117)}...` : excerpt;
    return `${title}: ${trimmed} — ${url}`;
  }
  return `${title} — ${url}`;
}

function getPlatformShareUrl(platform: SharePlatform, pageUrl: string, shareText: string): string | null {
  const url = encodeURIComponent(pageUrl);
  const text = encodeURIComponent(shareText);

  switch (platform) {
    case 'x':
      return `https://twitter.com/intent/tweet?url=${url}&text=${text}`;
    case 'facebook':
      return `https://www.facebook.com/sharer/sharer.php?u=${url}`;
    case 'whatsapp':
      return `https://wa.me/?text=${text}`;
    case 'telegram':
      return `https://t.me/share/url?url=${url}&text=${text}`;
    case 'copy':
      return null;
    default:
      return null;
  }
}

export function getShareUrl(platform: SharePlatform, hadithId: number, excerpt?: string): string | null {
  return getPlatformShareUrl(
    platform,
    buildHadithShareUrl(hadithId),
    buildShareText(hadithId, excerpt)
  );
}

export function getVerseShareUrl(
  platform: SharePlatform,
  surahId: number,
  verseNumber: number,
  surahName: string,
  excerpt?: string
): string | null {
  return getPlatformShareUrl(
    platform,
    buildVerseShareUrl(surahId, verseNumber),
    buildVerseShareText(surahName, verseNumber, surahId, excerpt)
  );
}

export function getBlogShareUrl(
  platform: SharePlatform,
  slug: string,
  title: string,
  excerpt?: string
): string | null {
  return getPlatformShareUrl(
    platform,
    buildBlogShareUrl(slug),
    buildBlogShareText(title, slug, excerpt)
  );
}

export function canUseNativeShare(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.share === 'function';
}

export async function nativeShare(hadithId: number, excerpt?: string): Promise<boolean> {
  if (!canUseNativeShare()) return false;
  try {
    await navigator.share({
      title: 'Hadislerimiz.com',
      text: buildShareText(hadithId, excerpt),
      url: buildHadithShareUrl(hadithId),
    });
    return true;
  } catch {
    return false;
  }
}

export async function nativeVerseShare(
  surahId: number,
  verseNumber: number,
  surahName: string,
  excerpt?: string
): Promise<boolean> {
  if (!canUseNativeShare()) return false;
  try {
    await navigator.share({
      title: `${surahName} Suresi, ${verseNumber}. Ayet`,
      text: buildVerseShareText(surahName, verseNumber, surahId, excerpt),
      url: buildVerseShareUrl(surahId, verseNumber),
    });
    return true;
  } catch {
    return false;
  }
}

export async function nativeBlogShare(
  slug: string,
  title: string,
  excerpt?: string
): Promise<boolean> {
  if (!canUseNativeShare()) return false;
  try {
    await navigator.share({
      title,
      text: buildBlogShareText(title, slug, excerpt),
      url: buildBlogShareUrl(slug),
    });
    return true;
  } catch {
    return false;
  }
}

export async function copyHadithLink(hadithId: number): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(buildHadithShareUrl(hadithId));
    return true;
  } catch {
    return false;
  }
}

export async function copyVerseLink(surahId: number, verseNumber: number): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(buildVerseShareUrl(surahId, verseNumber));
    return true;
  } catch {
    return false;
  }
}

export async function copyBlogLink(slug: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(buildBlogShareUrl(slug));
    return true;
  } catch {
    return false;
  }
}
