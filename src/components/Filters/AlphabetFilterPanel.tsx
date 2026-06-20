import React from 'react';
import { Search, X } from 'lucide-react';

export const TURKISH_LETTERS = [
  'A', 'B', 'C', 'Ç', 'D', 'E', 'F', 'G', 'Ğ', 'H',
  'I', 'İ', 'J', 'K', 'L', 'M', 'N', 'O', 'Ö', 'P',
  'R', 'S', 'Ş', 'T', 'U', 'Ü', 'V', 'Y', 'Z',
];

interface AlphabetFilterPanelProps {
  search: string;
  activeLetter: string;
  searchPlaceholder?: string;
  availableLetters?: Set<string>;
  onSearchChange: (value: string) => void;
  onClearSearch: () => void;
  onLetterClick: (letter: string) => void;
  onClearLetter: () => void;
}

export function AlphabetFilterPanel({
  search,
  activeLetter,
  searchPlaceholder = 'Ara...',
  availableLetters,
  onSearchChange,
  onClearSearch,
  onLetterClick,
  onClearLetter,
}: AlphabetFilterPanelProps) {
  return (
    <div className="theme-filter-panel">
      <div className="relative mb-5">
        <Search className="theme-search-icon absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4" />
        <input
          type="search"
          name="filter"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={searchPlaceholder}
          autoComplete="off"
          className="theme-search-input w-full pl-11 pr-10 py-3 rounded-xl border border-gray-200 text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-transparent transition text-sm"
        />
        {search && (
          <button
            type="button"
            onClick={onClearSearch}
            className="theme-filter-clear absolute right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full flex items-center justify-center transition"
            aria-label="Aramayı temizle"
          >
            <X className="w-3 h-3" />
          </button>
        )}
      </div>

      {!search && (
        <div className="flex flex-wrap gap-1.5">
          {TURKISH_LETTERS.map((letter) => {
            const disabled = availableLetters ? !availableLetters.has(letter) : false;
            return (
            <button
              key={letter}
              type="button"
              disabled={disabled}
              onClick={() => !disabled && onLetterClick(letter)}
              className={`w-8 h-8 rounded-lg text-xs font-semibold transition-all duration-150 ${
                disabled
                  ? 'bg-gray-50 text-gray-300 cursor-not-allowed opacity-40'
                  : activeLetter === letter
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'bg-amber-50 text-amber-800 hover:bg-amber-100'
              }`}
            >
              {letter}
            </button>
            );
          })}
          {activeLetter && (
            <button
              type="button"
              onClick={onClearLetter}
              className="px-3 h-8 rounded-lg text-xs font-medium theme-filter-clear-btn transition flex items-center gap-1"
            >
              <X className="w-3 h-3" /> Temizle
            </button>
          )}
        </div>
      )}
    </div>
  );
}
