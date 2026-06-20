import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useSEO } from '../hooks/useSEO';
import { useAuth } from '../hooks/useAuth';
import { SurahSelector } from '../components/Quran/SurahSelector';
import { VerseList } from '../components/Quran/VerseList';
import { TranslationSelector } from '../components/Quran/TranslationSelector';
import { QuranSurahStats } from '../components/Quran/QuranSurahStats';
import type { Surah as UiSurah, VerseState } from '../types/quran';
import type { Surah as ApiSurah, Verse as ApiVerse } from '../types/api';
import {
  getSurahs,
  getVersesBySurah,
  getTranslations,
  getStoredTranslationSlug,
  setStoredTranslationSlug,
  getQuranPreference,
  saveQuranPreference,
} from '../services/quranService';
import {
  getVerseStatesForSurah,
  toggleVerseFavorite,
  toggleVerseMemorized,
  toggleVerseRead,
} from '../services/quranUserService';
import {
  isQuranAutoResumeEnabled,
  loadQuranResume,
  saveQuranResume,
  setSkipScrollTop,
} from '../services/readingResumeService';
import { PageHeader } from '../components/PageHeader/PageHeader';
import { PageShell } from '../components/PageShell/PageShell';
import { PageDecor } from '../components/PageDecor/PageDecor';
import { quranSurahPath, surahIdFromSlug, surahSlugFromId } from '../utils/surahSlugs';

function mapSurah(s: ApiSurah): UiSurah {
  return {
    id: s.id,
    name: s.name,
    arabicName: s.arabic_name,
    verseCount: s.verse_count,
    slug: s.slug ?? surahSlugFromId(s.id),
  };
}

function mapVerse(v: ApiVerse & { translation?: string }) {
  return {
    id: v.id,
    number: v.number,
    arabic: v.arabic,
    translation: v.translation ?? v.turkish ?? '',
  };
}

export function Quran() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { surahSlug, verseNumber } = useParams<{ surahSlug?: string; verseNumber?: string }>();

  const [surahs, setSurahs] = useState<UiSurah[]>([]);
  const [translations, setTranslations] = useState<Awaited<ReturnType<typeof getTranslations>>>([]);
  const [selectedSlug, setSelectedSlug] = useState(getStoredTranslationSlug() ?? 'tr.diyanet');
  const [selectedSurah, setSelectedSurah] = useState(1);
  const [verses, setVerses] = useState<ReturnType<typeof mapVerse>[]>([]);
  const [verseStates, setVerseStates] = useState<Record<number, VerseState>>({});
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<number | null>(null);
  const [showTranslation, setShowTranslation] = useState(true);
  const lastVisibleVerseRef = useRef(1);
  const saveTimerRef = useRef<number | null>(null);

  const currentSurah = useMemo(
    () => surahs.find((s) => s.id === selectedSurah) ?? null,
    [surahs, selectedSurah]
  );

  const surahStats = useMemo(() => {
    let readCount = 0;
    let memorizedCount = 0;
    for (const verse of verses) {
      if (!verse.id) continue;
      const state = verseStates[verse.id];
      if (state?.isRead) readCount++;
      if (state?.isMemorized) memorizedCount++;
    }
    return { readCount, memorizedCount };
  }, [verses, verseStates]);

  const persistQuranPosition = useCallback((surahId: number, verseNum: number) => {
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = window.setTimeout(() => {
      saveQuranResume(surahId, verseNum);
    }, 400);
  }, []);

  useSEO({
    title: currentSurah ? `${currentSurah.name} Suresi` : 'Kuran-ı Kerim',
    description: currentSurah
      ? `${currentSurah.name} suresini Arapça metin ve Türkçe meal ile okuyun.`
      : 'Kuran-ı Kerim surelerini ve ayetlerini Türkçe mealleriyle birlikte okuyun.',
    canonical: currentSurah ? quranSurahPath(currentSurah.id) : '/kuran/fatiha',
  });

  useEffect(() => {
    const init = async () => {
      try {
        const [surahsData, transData] = await Promise.all([getSurahs(), getTranslations()]);
        setSurahs(surahsData.map(mapSurah));
        setTranslations(transData);

        let slug = getStoredTranslationSlug();
        if (user) {
          const pref = await getQuranPreference();
          if (pref?.slug) slug = pref.slug;
        }
        if (!slug && transData.length > 0) {
          slug = transData.find((t) => t.is_default)?.slug ?? transData[0].slug;
        }
        if (slug) setSelectedSlug(slug);
      } catch (error) {
        console.error(error);
      }
    };
    void init();
  }, [user]);

  useEffect(() => {
    if (surahs.length === 0) return;

    if (!surahSlug) {
      if (isQuranAutoResumeEnabled()) {
        const saved = loadQuranResume();
        if (saved) {
          setSkipScrollTop();
          navigate(quranSurahPath(saved.surahId), { replace: true });
          return;
        }
      }
      navigate(quranSurahPath(1), { replace: true });
      return;
    }

    const id = surahIdFromSlug(surahSlug);
    if (id) {
      setSelectedSurah(id);
    } else {
      navigate(quranSurahPath(1), { replace: true });
    }
  }, [surahSlug, surahs, navigate]);

  const loadVerses = useCallback(
    async (surahId: number, slug: string) => {
      setLoading(true);
      try {
        const data = await getVersesBySurah(surahId, slug);
        setVerses(data.map((v) => mapVerse(v as ApiVerse & { translation?: string })));

        if (user) {
          const states = await getVerseStatesForSurah(surahId);
          setVerseStates(states);
        } else {
          setVerseStates({});
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    },
    [user]
  );

  useEffect(() => {
    if (selectedSlug) {
      void loadVerses(selectedSurah, selectedSlug);
    }
  }, [selectedSurah, selectedSlug, loadVerses]);

  useEffect(() => {
    if (!verseNumber || loading || verses.length === 0) return;
    const num = parseInt(verseNumber, 10);
    if (!num || Number.isNaN(num)) return;

    lastVisibleVerseRef.current = num;
    saveQuranResume(selectedSurah, num);

    const timer = window.setTimeout(() => {
      const el = document.getElementById(`ayet-${num}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 150);

    return () => window.clearTimeout(timer);
  }, [verseNumber, loading, verses, selectedSurah]);

  useEffect(() => {
    if (loading || verses.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        let maxVisible = lastVisibleVerseRef.current;
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const id = entry.target.id;
          const match = /^ayet-(\d+)$/.exec(id);
          if (match) {
            const num = parseInt(match[1], 10);
            if (num > maxVisible) maxVisible = num;
          }
        }
        if (maxVisible !== lastVisibleVerseRef.current) {
          lastVisibleVerseRef.current = maxVisible;
          persistQuranPosition(selectedSurah, maxVisible);
        }
      },
      { root: null, rootMargin: '-20% 0px -55% 0px', threshold: 0 }
    );

    for (const verse of verses) {
      const el = document.getElementById(`ayet-${verse.number}`);
      if (el) observer.observe(el);
    }

    const onPageHide = () => {
      saveQuranResume(selectedSurah, lastVisibleVerseRef.current);
    };
    window.addEventListener('pagehide', onPageHide);

    return () => {
      observer.disconnect();
      window.removeEventListener('pagehide', onPageHide);
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
      }
    };
  }, [loading, verses, selectedSurah, persistQuranPosition]);

  const handleSurahSelect = (surahId: number) => {
    lastVisibleVerseRef.current = 1;
    saveQuranResume(surahId, 1);
    navigate(quranSurahPath(surahId));
  };

  const handleTranslationChange = async (slug: string) => {
    setSelectedSlug(slug);
    setStoredTranslationSlug(slug);
    if (user) {
      try {
        await saveQuranPreference(slug);
      } catch {
        /* local preference still works */
      }
    }
  };

  const requireAuth = () => {
    if (!user) {
      navigate('/giris');
      return false;
    }
    return true;
  };

  const handleToggle = async (
    verseId: number,
    action: 'favorite' | 'read' | 'memorized'
  ) => {
    if (!requireAuth()) return;
    setActionLoading(verseId);
    try {
      let newVal = false;
      if (action === 'favorite') newVal = await toggleVerseFavorite(verseId);
      if (action === 'read') newVal = await toggleVerseRead(verseId);
      if (action === 'memorized') newVal = await toggleVerseMemorized(verseId);

      setVerseStates((prev) => ({
        ...prev,
        [verseId]: {
          isFavorite: action === 'favorite' ? newVal : prev[verseId]?.isFavorite ?? false,
          isRead: action === 'read' ? newVal : prev[verseId]?.isRead ?? false,
          isMemorized: action === 'memorized' ? newVal : prev[verseId]?.isMemorized ?? false,
        },
      }));
    } catch (error) {
      console.error(error);
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <PageShell>
      <PageHeader
        title="Kur'an-ı Kerim"
        subtitle="Arapça Kur'an metni ve seçtiğiniz dilde meal."
        decorated
      />

      <PageDecor className="max-w-3xl mx-auto">
      <div className="space-y-6">
        <div className="theme-panel sticky top-14 z-40 rounded-xl shadow-sm p-4 md:p-5">
          <SurahSelector
            surahs={surahs}
            selectedSurah={selectedSurah}
            onSelect={handleSurahSelect}
          />
        </div>

        {translations.length > 0 && (
          <div className="theme-card shadow-sm p-4 md:p-5">
            <div className="flex flex-nowrap items-center gap-2">
              <div className="min-w-0 flex-1">
                <TranslationSelector
                  translations={translations}
                  selectedSlug={selectedSlug}
                  onChange={handleTranslationChange}
                />
              </div>
              <button
                type="button"
                onClick={() => setShowTranslation((v) => !v)}
                className="theme-btn-soft flex-shrink-0 inline-flex items-center gap-1.5 px-2.5 sm:px-4 py-2.5 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap"
              >
                {showTranslation ? (
                  <>
                    <EyeOff className="w-4 h-4" />
                    Meali gizle
                  </>
                ) : (
                  <>
                    <Eye className="w-4 h-4" />
                    Meali göster
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {user && !loading && (
          <QuranSurahStats
            readCount={surahStats.readCount}
            memorizedCount={surahStats.memorizedCount}
          />
        )}

        {loading ? (
          <div className="text-center text-gray-600 py-12">Yükleniyor...</div>
        ) : (
          <VerseList
            surah={currentSurah}
            verses={verses}
            showTranslation={showTranslation}
            isLoggedIn={!!user}
            verseStates={verseStates}
            actionLoading={actionLoading}
            onToggleFavorite={(id) => handleToggle(id, 'favorite')}
            onToggleRead={(id) => handleToggle(id, 'read')}
            onToggleMemorized={(id) => handleToggle(id, 'memorized')}
          />
        )}
      </div>
      </PageDecor>
    </PageShell>
  );
}
