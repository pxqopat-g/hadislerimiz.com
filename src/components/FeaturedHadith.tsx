import React, { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { HeroMetaLinks } from './HeroMetaLinks';
import { useAccessibility } from './Accessibility/AccessibilityProvider';
import type { HadithCitation } from '../types/citation';

interface FeaturedHadithProps {
  text: string;
  label?: string;
  author: string;
  source?: string;
  sourceRaw?: string;
  citations?: HadithCitation[];
  hadithId?: number;
  href?: string;
  loading?: boolean;
  /** Verse hero */
  surahName?: string;
  surahId?: number;
  surahSlug?: string;
  verseNumber?: number;
  translationText?: string;
}

const WORD_MS = 120;
const OVERLAY_MS = 100;
const QUOTE_START_MS = 700;
const META_AFTER_WORDS_MS = 400;
const DONE_AFTER_META_MS = 800;

export function FeaturedHadith({
  text,
  label = 'Hadis-i Şerif',
  author,
  source,
  sourceRaw,
  citations,
  hadithId,
  href,
  loading = false,
  surahName,
  surahId,
  surahSlug,
  verseNumber,
  translationText,
}: FeaturedHadithProps) {
  const { settings } = useAccessibility();
  const isIslamicTheme = settings.siteTheme === 'islamic';
  const isDarkMode = settings.darkMode;
  const [phase, setPhase] = useState<'hidden' | 'overlay' | 'quote' | 'meta' | 'done'>('hidden');
  const [visibleWords, setVisibleWords] = useState(0);
  const words = text.split(' ');
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const isVerse = !!surahName;

  useEffect(() => {
    if (loading) {
      setPhase('overlay');
      setVisibleWords(0);
      return;
    }

    const timers: ReturnType<typeof setTimeout>[] = [];
    let wordInterval: ReturnType<typeof setInterval> | null = null;

    const clearAll = () => {
      timers.forEach(clearTimeout);
      if (wordInterval) clearInterval(wordInterval);
    };

    timers.push(setTimeout(() => setPhase('overlay'), OVERLAY_MS));

    timers.push(setTimeout(() => {
      setPhase('quote');
      let count = 0;
      wordInterval = setInterval(() => {
        count++;
        setVisibleWords(count);
        if (count >= words.length) {
          if (wordInterval) clearInterval(wordInterval);
          wordInterval = null;
          timers.push(setTimeout(() => {
            setVisibleWords(words.length);
            setPhase('meta');
          }, META_AFTER_WORDS_MS));
          timers.push(setTimeout(() => setPhase('done'), META_AFTER_WORDS_MS + DONE_AFTER_META_MS));
        }
      }, WORD_MS);
    }, QUOTE_START_MS));

    const onVisibility = () => {
      if (document.hidden) return;
      const currentPhase = phaseRef.current;
      if (currentPhase === 'meta' || currentPhase === 'done') {
        setVisibleWords(words.length);
      }
    };

    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      clearAll();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [loading, text, words.length]);

  return (
    <div className="relative featuredHadith w-full max-w-[100vw] overflow-x-hidden overflow-y-hidden isolate">
      <div
        className={`absolute inset-0 transition-opacity duration-700 ${
          isIslamicTheme
            ? isDarkMode
              ? 'featured-hadith-bg-islamic'
              : 'featured-hadith-bg-islamic-light'
            : 'bg-gradient-to-br from-[#2a1708] via-[#3d2410] to-[#1f1205]'
        }`}
        style={{ opacity: phase === 'hidden' ? 0 : 1 }}
      />

      <div
        className={`absolute -top-1/3 -left-1/4 w-[70%] h-[90%] rounded-full blur-3xl animate-aurora ${
          isIslamicTheme
            ? 'featured-hadith-aurora-islamic-1'
            : 'bg-[radial-gradient(circle_at_center,rgba(245,158,11,0.5),transparent_60%)]'
        }`}
        style={{ opacity: phase === 'hidden' ? 0 : 1, transition: 'opacity 900ms ease' }}
      />
      <div
        className={`absolute -bottom-1/3 -right-1/4 w-[75%] h-[95%] rounded-full blur-3xl animate-aurora-slow ${
          isIslamicTheme
            ? 'featured-hadith-aurora-islamic-2'
            : 'bg-[radial-gradient(circle_at_center,rgba(234,179,8,0.38),transparent_65%)]'
        }`}
        style={{ opacity: phase === 'hidden' ? 0 : 1, transition: 'opacity 900ms ease' }}
      />
      <div
        className={`absolute top-1/4 right-1/3 w-[50%] h-[60%] rounded-full blur-3xl animate-aurora ${
          isIslamicTheme
            ? 'featured-hadith-aurora-islamic-3'
            : 'bg-[radial-gradient(circle_at_center,rgba(202,138,4,0.3),transparent_70%)]'
        }`}
        style={{ opacity: phase === 'hidden' ? 0 : 1, transition: 'opacity 1200ms ease', animationDelay: '2s' }}
      />

      <div className="absolute top-12 left-[12%] w-2 h-2 rounded-full bg-amber-300/80 shadow-[0_0_20px_rgba(252,211,77,0.9)] animate-float-orb" style={{ animationDelay: '0s' }} />
      <div className="absolute top-24 right-[18%] w-1.5 h-1.5 rounded-full bg-yellow-200/70 shadow-[0_0_16px_rgba(254,240,138,0.8)] animate-float-orb" style={{ animationDelay: '1.5s' }} />
      <div className="absolute bottom-20 left-[20%] w-1 h-1 rounded-full bg-amber-200/80 shadow-[0_0_12px_rgba(253,230,138,0.9)] animate-float-orb" style={{ animationDelay: '3s' }} />
      <div className="absolute bottom-32 right-[14%] w-2 h-2 rounded-full bg-orange-200/60 shadow-[0_0_18px_rgba(254,215,170,0.7)] animate-float-orb" style={{ animationDelay: '2.2s' }} />

      <div
        className="absolute inset-0 opacity-[0.05] mix-blend-overlay pointer-events-none"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
          backgroundRepeat: 'repeat',
          backgroundSize: '128px 128px',
        }}
      />

      <div className="relative max-w-4xl mx-auto px-6 py-20 md:py-28 text-center">
        <div
          className="flex items-center justify-center gap-3 mb-10 transition-all duration-700"
          style={{ opacity: phase === 'hidden' || phase === 'overlay' ? 0 : 1, transform: phase === 'hidden' || phase === 'overlay' ? 'translateY(-8px)' : 'translateY(0)' }}
        >
          <span className="block h-px w-16 bg-gradient-to-r from-transparent to-amber-300/70" />
          <span className="text-amber-200/90 text-xs tracking-[0.35em] uppercase font-light select-none drop-shadow-[0_1px_8px_rgba(251,191,36,0.35)]">
            {label}
          </span>
          <span className="block h-px w-16 bg-gradient-to-l from-transparent to-amber-300/70" />
        </div>

        <blockquote className="font-islamic mb-10">
          {loading ? (
            <p className="text-lg md:text-xl text-amber-200/85 animate-pulse" aria-live="polite">
              Yükleniyor…
            </p>
          ) : (
            <p
              className={`featured-hadith-quote leading-quran text-white tracking-wide drop-shadow-[0_2px_20px_rgba(0,0,0,0.35)] break-words ${
                isVerse
                  ? 'text-2xl md:text-3xl lg:text-4xl font-quran'
                  : 'text-2xl md:text-4xl lg:text-5xl leading-relaxed'
              }`}
              dir={isVerse ? 'rtl' : undefined}
              style={isVerse ? { unicodeBidi: 'isolate' } : undefined}
            >
              {words.map((word, i) => (
                <span
                  key={i}
                  className="inline-block transition-all duration-500"
                  style={{
                    opacity: visibleWords > i ? 1 : 0,
                    transform: visibleWords > i ? 'translateY(0)' : 'translateY(12px)',
                  }}
                >
                  {word}{i < words.length - 1 ? '\u00A0' : ''}
                </span>
              ))}
            </p>
          )}
          {!loading && isVerse && translationText && (
            <p
              className="mt-5 text-base md:text-lg lg:text-xl text-amber-100/90 leading-relaxed max-w-2xl mx-auto font-islamic transition-all duration-700"
              dir="ltr"
              style={{
                opacity: phase === 'meta' || phase === 'done' ? 1 : 0,
                transform: phase === 'meta' || phase === 'done' ? 'translateY(0)' : 'translateY(8px)',
              }}
            >
              {translationText}
            </p>
          )}
        </blockquote>

        <div
          className="flex items-center justify-center gap-2 mb-8 transition-all duration-700"
          style={{
            opacity: phase === 'meta' || phase === 'done' ? 1 : 0,
            transform: phase === 'meta' || phase === 'done' ? 'scaleX(1)' : 'scaleX(0.4)',
          }}
        >
          <span className="block h-px w-10 theme-separator-line" />
          <span className="theme-separator-dot" />
          <span className="block h-px w-10 theme-separator-line" />
        </div>

        <div
          className="flex flex-col items-center gap-4 transition-all duration-700"
          dir="ltr"
          style={{
            opacity: !loading && (phase === 'meta' || phase === 'done') ? 1 : 0,
            transform: !loading && (phase === 'meta' || phase === 'done') ? 'translateY(0)' : 'translateY(10px)',
          }}
        >
          <HeroMetaLinks
            author={author}
            sourceLabel={source}
            citations={citations}
            sourceRaw={sourceRaw}
            hadithId={hadithId}
            surahName={surahName}
            surahId={surahId}
            surahSlug={surahSlug}
            verseNumber={verseNumber}
          />
          {href && (
            <Link
              to={href}
              className="block text-amber-200/80 text-sm tracking-wide hover:text-amber-100 hover:underline transition-colors"
            >
              Tamamını oku →
            </Link>
          )}
        </div>
      </div>

      <div
        className={`absolute bottom-0 left-0 right-0 h-20 pointer-events-none ${
          isIslamicTheme
            ? 'featured-hadith-fade-islamic'
            : 'bg-gradient-to-t from-[#1a0e04]/85 to-transparent'
        }`}
      />
    </div>
  );
}
