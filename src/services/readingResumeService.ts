import type { ApiUser } from '../types/api';

const QURAN_KEY = 'hadislerimiz_quran_resume';
const HADITH_KEY = 'hadislerimiz_hadith_resume';
const PREFS_KEY = 'hadislerimiz_reading_prefs';
const SCROLL_SKIP_KEY = 'hadislerimiz_skip_scroll_top';
const HADITH_DISMISS_PREFIX = 'hadislerimiz_hadith_resume_dismiss_';
const RESUME_FULFILLED_KEY = 'hadislerimiz_resume_fulfilled';

const MAX_AGE_MS = 90 * 24 * 60 * 60 * 1000;

export interface ReadingPreferences {
  hadithResumePromptEnabled: boolean;
  quranAutoResumeEnabled: boolean;
}

export interface QuranResume {
  surahId: number;
  verseNumber: number;
  updatedAt: string;
}

export interface HadithResume {
  kind: 'detail' | 'list';
  path: string;
  hadithId?: number;
  hadithLabel?: string;
  page?: number;
  scrollY: number;
  listTitle?: string;
  updatedAt: string;
}

const DEFAULT_PREFS: ReadingPreferences = {
  hadithResumePromptEnabled: true,
  quranAutoResumeEnabled: true,
};

function safeParse<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function isResumeStale(updatedAt: string): boolean {
  const ts = Date.parse(updatedAt);
  if (Number.isNaN(ts)) return true;
  return Date.now() - ts > MAX_AGE_MS;
}

export function loadQuranResume(): QuranResume | null {
  const data = safeParse<QuranResume>(localStorage.getItem(QURAN_KEY));
  if (!data || !data.surahId || !data.updatedAt) return null;
  if (isResumeStale(data.updatedAt)) {
    clearQuranResume();
    return null;
  }
  return {
    surahId: data.surahId,
    verseNumber: Math.max(1, data.verseNumber || 1),
    updatedAt: data.updatedAt,
  };
}

export function saveQuranResume(surahId: number, verseNumber: number): void {
  localStorage.setItem(
    QURAN_KEY,
    JSON.stringify({
      surahId,
      verseNumber: Math.max(1, verseNumber),
      updatedAt: new Date().toISOString(),
    } satisfies QuranResume)
  );
}

export function clearQuranResume(): void {
  localStorage.removeItem(QURAN_KEY);
}

export function loadHadithResume(): HadithResume | null {
  const data = safeParse<HadithResume>(localStorage.getItem(HADITH_KEY));
  if (!data || !data.path || !data.updatedAt) return null;
  if (isResumeStale(data.updatedAt)) {
    clearHadithResume();
    return null;
  }
  return data;
}

export function saveHadithResume(resume: Omit<HadithResume, 'updatedAt'>): void {
  localStorage.setItem(
    HADITH_KEY,
    JSON.stringify({
      ...resume,
      scrollY: Math.max(0, resume.scrollY ?? 0),
      updatedAt: new Date().toISOString(),
    } satisfies HadithResume)
  );
}

export function clearHadithResume(): void {
  localStorage.removeItem(HADITH_KEY);
}

export function loadReadingPreferences(): ReadingPreferences {
  const data = safeParse<ReadingPreferences>(localStorage.getItem(PREFS_KEY));
  if (!data) return { ...DEFAULT_PREFS };
  return {
    hadithResumePromptEnabled: data.hadithResumePromptEnabled !== false,
    quranAutoResumeEnabled: data.quranAutoResumeEnabled !== false,
  };
}

export function saveReadingPreferences(prefs: ReadingPreferences): void {
  localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
}

export function isHadithResumePromptEnabled(): boolean {
  return loadReadingPreferences().hadithResumePromptEnabled;
}

export function isQuranAutoResumeEnabled(): boolean {
  return loadReadingPreferences().quranAutoResumeEnabled;
}

export function syncReadingPreferencesFromUser(user: ApiUser): void {
  saveReadingPreferences({
    hadithResumePromptEnabled: user.hadith_resume_prompt_enabled !== false,
    quranAutoResumeEnabled: user.quran_auto_resume_enabled !== false,
  });
}

export function readingPreferencesFromUser(user: ApiUser): ReadingPreferences {
  return {
    hadithResumePromptEnabled: user.hadith_resume_prompt_enabled !== false,
    quranAutoResumeEnabled: user.quran_auto_resume_enabled !== false,
  };
}

export function setSkipScrollTop(): void {
  sessionStorage.setItem(SCROLL_SKIP_KEY, '1');
}

export function consumeSkipScrollTop(): boolean {
  const val = sessionStorage.getItem(SCROLL_SKIP_KEY);
  if (val) {
    sessionStorage.removeItem(SCROLL_SKIP_KEY);
    return true;
  }
  return false;
}

export function dismissHadithResumeForSession(updatedAt: string): void {
  sessionStorage.setItem(`${HADITH_DISMISS_PREFIX}${updatedAt}`, '1');
}

export function isHadithResumeDismissed(updatedAt: string): boolean {
  return sessionStorage.getItem(`${HADITH_DISMISS_PREFIX}${updatedAt}`) === '1';
}

export function resumeTargetKey(
  resume: Pick<HadithResume, 'kind' | 'path' | 'page' | 'hadithId'>
): string {
  if (resume.kind === 'detail') return `detail:${resume.hadithId ?? 0}`;
  return `list:${resume.path}:${resume.page ?? 1}`;
}

export function markResumeTargetFulfilled(resume: HadithResume): void {
  sessionStorage.setItem(RESUME_FULFILLED_KEY, resumeTargetKey(resume));
}

/** Devam et ile hedefe varıldığında işareti tüket. */
export function clearResumeFulfilledIfMatches(
  current: { kind: 'detail' | 'list'; path: string; hadithId?: number; page?: number }
): boolean {
  const key = sessionStorage.getItem(RESUME_FULFILLED_KEY);
  if (!key || key !== resumeTargetKey({ kind: current.kind, path: current.path, page: current.page, hadithId: current.hadithId })) {
    return false;
  }
  sessionStorage.removeItem(RESUME_FULFILLED_KEY);
  return true;
}

export function hadithListPath(categorySlug?: string | null): string {
  return categorySlug ? `/hadisler/kategori/${categorySlug}` : '/hadisler';
}

export function matchesHadithResume(
  saved: HadithResume,
  current: { kind: 'detail' | 'list'; path: string; hadithId?: number; page?: number }
): boolean {
  if (saved.kind !== current.kind) return false;
  if (saved.path !== current.path) return false;
  if (saved.kind === 'detail') {
    return saved.hadithId === current.hadithId;
  }
  return (saved.page ?? 1) === (current.page ?? 1);
}

export function shouldShowHadithResumePrompt(saved: HadithResume | null): saved is HadithResume {
  if (!saved) return false;
  if (!isHadithResumePromptEnabled()) return false;
  if (isHadithResumeDismissed(saved.updatedAt)) return false;
  return true;
}

/** Liste sayfasında devam öner; detay sayfasında asla sorma. */
export function shouldPromptHadithResume(
  saved: HadithResume | null,
  current: { kind: 'detail' | 'list'; path: string; hadithId?: number; page?: number }
): saved is HadithResume {
  if (!shouldShowHadithResumePrompt(saved)) return false;
  if (current.kind === 'detail') return false;
  if (matchesHadithResume(saved, current)) return false;
  if (saved.kind === 'detail') return true;
  return saved.path !== current.path || (saved.page ?? 1) !== (current.page ?? 1);
}
