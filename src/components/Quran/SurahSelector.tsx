import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Surah } from '../../types/quran';

interface SurahSelectorProps {
  surahs: Surah[];
  selectedSurah: number;
  onSelect: (surahId: number) => void;
}

export function SurahSelector({ surahs, selectedSurah, onSelect }: SurahSelectorProps) {
  const currentIndex = surahs.findIndex((s) => s.id === selectedSurah);
  const canGoPrev = currentIndex > 0;
  const canGoNext = currentIndex >= 0 && currentIndex < surahs.length - 1;

  const goPrev = () => {
    if (canGoPrev) onSelect(surahs[currentIndex - 1].id);
  };

  const goNext = () => {
    if (canGoNext) onSelect(surahs[currentIndex + 1].id);
  };

  const navBtnClass =
    'theme-btn-soft flex-shrink-0 p-2.5 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed transition-colors';

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={goPrev}
        disabled={!canGoPrev}
        className={navBtnClass}
        aria-label="Önceki sure"
      >
        <ChevronLeft className="w-5 h-5" />
      </button>

      <select
        id="surah-selector"
        name="surah"
        value={selectedSurah}
        onChange={(e) => onSelect(Number(e.target.value))}
        autoComplete="off"
        className="theme-select flex-1 min-w-0 p-3 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
      >
        {surahs.map((surah) => (
          <option key={surah.id} value={surah.id}>
            {surah.id}. {surah.name} ({surah.verseCount})
          </option>
        ))}
      </select>

      <button
        type="button"
        onClick={goNext}
        disabled={!canGoNext}
        className={navBtnClass}
        aria-label="Sonraki sure"
      >
        <ChevronRight className="w-5 h-5" />
      </button>
    </div>
  );
}
