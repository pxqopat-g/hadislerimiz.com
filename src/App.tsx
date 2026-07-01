import { useEffect, useState } from 'react';
import { QuoteCard } from './components/QuoteCard';
import { FeaturedHadith } from './components/FeaturedHadith';
import { ResourceLists } from './components/ResourceLists';
import { getRandomHadiths } from './services/hadithService';
import { getRandomHeroContent, type HeroContent } from './services/heroHadithService';
import { useSEO } from './hooks/useSEO';
import type { HadithWithNarrator } from './types/api';
import { ReadingNudgeBanner } from './components/Auth/ReadingNudgeBanner';
import { SpecialDayBanner } from './components/Calendar/SpecialDayBanner';
import { PageShell } from './components/PageShell/PageShell';
import { HadithStatusProvider } from './contexts/HadithStatusContext';
import { HomeBlogSection } from './components/Blog/HomeBlogSection';

const FALLBACK_HERO = {
  text: 'En hayırlınız, ahlakı en güzel olanınızdır.',
  label: 'Hadis-i Şerif',
  author: 'Hz. Muhammed (s.a.v.)',
  source: 'Sahih-i Buhari',
};

export default function App() {
  useSEO({
    title: 'Hadis-i Şeriflerimiz',
    description: 'Hz. Peygamber\'in (s.a.v.) hadis-i şeriflerini keşfedin. Binlerce hadis, konularına göre kategorize edilmiş şekilde sunulmaktadır.',
    canonical: '/',
  });

  const [hadiths, setHadiths] = useState<HadithWithNarrator[]>([]);
  const [hero, setHero] = useState<HeroContent | null>(null);
  const [heroLoading, setHeroLoading] = useState(true);
  const [heroError, setHeroError] = useState(false);

  useEffect(() => {
    setHeroLoading(true);
    setHeroError(false);
    getRandomHeroContent()
      .then(setHero)
      .catch((error) => {
        console.error('Failed to load hero content:', error);
        setHeroError(true);
      })
      .finally(() => setHeroLoading(false));
  }, []);

  useEffect(() => {
    getRandomHadiths(3, { short: true })
      .then(setHadiths)
      .catch((error) => console.error('Failed to load hadiths:', error));
  }, []);

  const heroProps = heroLoading
    ? {
        loading: true,
        text: '',
        label: FALLBACK_HERO.label,
        author: FALLBACK_HERO.author,
      }
    : heroError || !hero
      ? {
          loading: false,
          text: FALLBACK_HERO.text,
          label: FALLBACK_HERO.label,
          author: FALLBACK_HERO.author,
          source: FALLBACK_HERO.source,
        }
      : hero.content_type === 'verse'
        ? {
            loading: false,
            text: hero.arabic_text ?? hero.display_text,
            translationText: hero.translation_text ?? undefined,
            label: hero.label,
            author: `${hero.surah_name} — ${hero.verse_number}. Ayet`,
            href: hero.href,
            surahName: hero.surah_name,
            surahId: hero.surah_id,
            surahSlug: hero.surah_slug,
            verseNumber: hero.verse_number,
          }
        : {
            loading: false,
            text: hero.display_text,
            label: hero.label,
            author: FALLBACK_HERO.author,
            source: hero.hadith.source,
            sourceRaw: hero.hadith.source_raw ?? hero.hadith.source,
            citations: hero.hadith.citations,
            hadithId: hero.hadith.id,
            href: hero.href,
          };

  return (
    <div>
      <FeaturedHadith {...heroProps} />

      <PageShell variant="wide" className="py-12">
        <SpecialDayBanner />
        <ReadingNudgeBanner variant="home" />
        <section className="mb-16">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-islamic font-bold theme-section-title mb-3">
              Hadislerden Seçmeler
            </h2>
            <p className="text-gray-600 max-w-2xl mx-auto">
              Her ziyaretinizde farklı hadislerle manevi değerlerimizi hatırlayalım.
            </p>
            <div className="flex items-center justify-center gap-3 mt-4">
              <span className="h-px w-12 bg-gradient-to-r from-transparent to-amber-400/80" />
              <span className="text-amber-500/90 text-sm select-none" aria-hidden="true">
                ۞
              </span>
              <span className="h-px w-12 bg-gradient-to-l from-transparent to-amber-400/80" />
            </div>
          </div>
          <HadithStatusProvider hadithIds={hadiths.map((h) => h.id)}>
            <div className="grid gap-8 md:grid-cols-3">
              {hadiths.map((hadith) => (
                <QuoteCard key={hadith.id} hadith={hadith} collapsibleSource />
              ))}
            </div>
          </HadithStatusProvider>
        </section>

        <HomeBlogSection />

        <ResourceLists />
      </PageShell>
    </div>
  );
}
