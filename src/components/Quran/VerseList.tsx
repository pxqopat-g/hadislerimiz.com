import React from 'react';
import type { Surah, Verse } from '../../types/quran';
import { VerseActionBar } from './VerseActionBar';

interface VerseListProps {
  surah?: Surah | null;
  verses: Verse[];
  showTranslation?: boolean;
  verseStates?: Record<number, { isFavorite: boolean; isRead: boolean; isMemorized: boolean }>;
  isLoggedIn?: boolean;
  onToggleFavorite?: (verseId: number) => void;
  onToggleRead?: (verseId: number) => void;
  onToggleMemorized?: (verseId: number) => void;
  actionLoading?: number | null;
}

function verseCardClass(isRead: boolean, isMemorized: boolean): string {
  if (isMemorized) {
    return 'theme-verse-memorized border-amber-500/70';
  }
  if (isRead) {
    return 'theme-verse-read border-emerald-500/60';
  }
  return 'theme-verse-default border-transparent';
}

function VerseNumberBadge({ number }: { number: number }) {
  return (
    <div className="theme-verse-badge flex-shrink-0 w-14 md:w-16 flex items-center justify-center self-stretch border-l">
      <div className="relative flex items-center justify-center w-9 h-9 md:w-10 md:h-10" aria-hidden="true">
        <div className="absolute inset-0 rounded-full bg-gradient-to-br from-amber-500 via-amber-600 to-amber-800 shadow-sm" />
        <div className="absolute inset-[2px] rounded-full border border-amber-200/50" />
        <span className="relative text-amber-50 font-bold text-sm md:text-base leading-none pt-px">
          {number}
        </span>
      </div>
    </div>
  );
}

export function VerseList({
  surah,
  verses,
  showTranslation = true,
  verseStates,
  isLoggedIn,
  onToggleFavorite,
  onToggleRead,
  onToggleMemorized,
  actionLoading,
}: VerseListProps) {
  const showUserActions =
    isLoggedIn && onToggleFavorite && onToggleRead && onToggleMemorized;
  const showActionBar = !!surah;

  return (
    <div className="space-y-6">
      {surah && (
        <div className="text-center py-4 px-2">
          <p className="text-3xl md:text-4xl font-quran theme-quran-arabic leading-quran mb-3" dir="rtl">
            {surah.arabicName}
          </p>
          <div className="flex items-center justify-center gap-3 mb-3">
            <span className="h-px w-10 sm:w-16 bg-gradient-to-r from-transparent to-amber-400/80" />
            <span className="text-amber-500/90 text-sm select-none" aria-hidden="true">
              ۞
            </span>
            <span className="h-px w-10 sm:w-16 bg-gradient-to-l from-transparent to-amber-400/80" />
          </div>
          <p className="text-lg font-medium theme-quran-title">{surah.name}</p>
        </div>
      )}

      <div className="space-y-4">
        {verses.map((verse) => {
          const state = verse.id ? verseStates?.[verse.id] : undefined;
          const isRead = state?.isRead ?? false;
          const isMemorized = state?.isMemorized ?? false;
          const isFavorite = state?.isFavorite ?? false;
          const cardClass = verseCardClass(isRead, isMemorized);

          return (
            <article
              key={verse.id ?? verse.number}
              id={`ayet-${verse.number}`}
              role={showUserActions && verse.id ? 'button' : undefined}
              tabIndex={showUserActions && verse.id ? 0 : undefined}
              onClick={() => {
                if (showUserActions && verse.id) {
                  onToggleRead(verse.id);
                }
              }}
              onKeyDown={(e) => {
                if (showUserActions && verse.id && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault();
                  onToggleRead(verse.id);
                }
              }}
              className={`flex flex-col overflow-hidden rounded-xl border-2 shadow-sm transition-colors ${cardClass} ${
                showUserActions && verse.id ? 'cursor-pointer hover:shadow-md hover:border-amber-200/50' : ''
              }`}
            >
              {showActionBar && (
                <div
                  className="theme-verse-actions w-full px-3 py-1.5 border-b"
                  dir="ltr"
                  onClick={(e) => e.stopPropagation()}
                >
                  <VerseActionBar
                    compact
                    isFavorite={isFavorite}
                    isRead={isRead}
                    isMemorized={isMemorized}
                    loading={actionLoading === verse.id}
                    onToggleFavorite={
                      showUserActions && verse.id ? () => onToggleFavorite!(verse.id!) : undefined
                    }
                    onToggleRead={
                      showUserActions && verse.id ? () => onToggleRead!(verse.id!) : undefined
                    }
                    onToggleMemorized={
                      showUserActions && verse.id ? () => onToggleMemorized!(verse.id!) : undefined
                    }
                    share={{
                      surahId: surah.id,
                      verseNumber: verse.number,
                      surahName: surah.name,
                      excerpt: verse.translation,
                    }}
                  />
                </div>
              )}

              <div className="flex flex-1 min-w-0">
                <div className="flex-1 min-w-0 p-4 md:p-5" dir="rtl">
                  <p className="text-2xl md:text-3xl font-quran theme-quran-arabic leading-quran text-right">
                    {verse.arabic}
                  </p>

                  {showTranslation && (
                    <>
                      <div className="flex justify-start my-4">
                        <span className="w-[60%] h-px bg-gradient-to-l from-amber-400/90 to-amber-200/30" />
                      </div>
                      <p className="theme-quran-translation leading-relaxed text-right" dir="ltr">
                        {verse.translation}
                      </p>
                    </>
                  )}
                </div>

                <VerseNumberBadge number={verse.number} />
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
