import React from 'react';
import type { QuranTranslation } from '../../types/quran';

interface TranslationSelectorProps {
  translations: QuranTranslation[];
  selectedSlug: string;
  onChange: (slug: string) => void;
}

export function TranslationSelector({
  translations,
  selectedSlug,
  onChange,
}: TranslationSelectorProps) {
  return (
    <select
      id="quran-translation"
      name="translation"
      value={selectedSlug}
      onChange={(e) => onChange(e.target.value)}
      autoComplete="off"
      className="w-full min-w-0 p-2.5 sm:p-3 border border-amber-200/80 rounded-lg bg-white text-gray-900 text-sm sm:text-base focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
      aria-label="Meal seçimi"
    >
      {translations.map((t) => (
        <option key={t.slug} value={t.slug}>
          {t.name}
          {t.translator && t.translator !== t.name ? ` — ${t.translator}` : ''}
        </option>
      ))}
    </select>
  );
}
