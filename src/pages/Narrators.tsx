import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { User, ChevronRight } from 'lucide-react';
import { useSEO } from '../hooks/useSEO';
import { getNarrators, getCachedNarratorLetters } from '../services/tagService';
import type { HadithTag } from '../types/tag';
import { PageHeader } from '../components/PageHeader/PageHeader';
import { PageShell } from '../components/PageShell/PageShell';
import { AlphabetFilterPanel, TURKISH_LETTERS } from '../components/Filters/AlphabetFilterPanel';

export function Narrators() {
  const [narrators, setNarrators] = useState<HadithTag[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [activeLetter, setActiveLetter] = useState('');
  const [availableLetters, setAvailableLetters] = useState<Set<string>>(new Set());

  useSEO({
    title: 'Hadis Nakledenler',
    description:
      'Hadis-i şerifleri nakleden sahabe-i kiram ve ravilerin listesi. Bir isme tıklayarak o ravinin naklettiği hadisleri inceleyin.',
    canonical: '/nakledenler',
  });

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 200);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const withMeta = debouncedSearch === '' && activeLetter === '';
      const data = await getNarrators(debouncedSearch, debouncedSearch ? '' : activeLetter, {
        meta: withMeta,
      });
      setNarrators(data);

      if (withMeta) {
        const cached = getCachedNarratorLetters();
        if (cached) {
          setAvailableLetters(new Set(cached.filter((l) => TURKISH_LETTERS.includes(l))));
        }
      }
    } catch (err) {
      console.error('Failed to load narrators:', err);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, activeLetter]);

  useEffect(() => {
    load();
  }, [load]);

  const grouped = useMemo(() => {
    const groups = new Map<string, HadithTag[]>();
    narrators.forEach((n) => {
      const first = (n.name.charAt(0) || '').toLocaleUpperCase('tr');
      const letter = TURKISH_LETTERS.includes(first) ? first : '#';
      if (!groups.has(letter)) groups.set(letter, []);
      groups.get(letter)!.push(n);
    });
    return Array.from(groups.entries()).sort((a, b) =>
      a[0].localeCompare(b[0], 'tr')
    );
  }, [narrators]);

  const total = narrators.length;

  return (
    <PageShell variant="wide">
        <PageHeader
          title="Nakledenler"
          subtitle="Hadis-i şerifleri bize ulaştıran sahabe ve ravileri keşfedin."
        />

        <AlphabetFilterPanel
          search={search}
          activeLetter={activeLetter}
          availableLetters={availableLetters}
          searchPlaceholder="Nakleden ara..."
          onSearchChange={(v) => {
            setSearch(v);
            if (v) setActiveLetter('');
          }}
          onClearSearch={() => setSearch('')}
          onLetterClick={(l) => {
            setSearch('');
            setDebouncedSearch('');
            setActiveLetter((prev) => (prev === l ? '' : l));
          }}
          onClearLetter={() => setActiveLetter('')}
        />

        <p className="text-xs text-gray-500 mb-4">
          {loading ? 'Yükleniyor...' : `${total} nakleden`}
        </p>

        {loading ? (
          <NarratorsSkeleton />
        ) : narrators.length === 0 ? (
          <div className="bg-white rounded-2xl border border-amber-100 p-10 text-center">
            <User className="w-10 h-10 text-amber-400 mx-auto mb-3" />
            <p className="text-gray-600">
              {debouncedSearch
                ? 'Aramanızla eşleşen nakleden bulunamadı.'
                : 'Nakleden bulunmuyor.'}
            </p>
          </div>
        ) : (
          <div className="space-y-8">
            {grouped.map(([letter, items]) => (
              <section key={letter}>
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 font-islamic font-bold flex items-center justify-center">
                    {letter}
                  </div>
                  <div className="h-px flex-1 bg-gradient-to-r from-amber-200 to-transparent" />
                  <span className="text-xs text-gray-500">{items.length}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                  {items.map((n) => (
                    <NarratorCard key={n.id} narrator={n} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
    </PageShell>
  );
}

function NarratorCard({ narrator }: { narrator: HadithTag }) {
  return (
    <Link
      to={`/nakledenler/${narrator.slug}`}
      className="group bg-white rounded-xl border border-amber-100 p-3.5 hover:border-amber-300 hover:shadow-md transition-all duration-200 flex items-center gap-3"
    >
      <div className="w-9 h-9 rounded-lg theme-narrator-icon-bg flex items-center justify-center flex-shrink-0 transition-colors">
        <User className="w-4 h-4 theme-narrator-icon" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="font-islamic text-gray-900 text-sm group-hover:text-amber-700 transition-colors truncate">
          {narrator.name}
          {narrator.description ? (
            <span className="text-gray-500 font-normal"> {narrator.description}</span>
          ) : null}
        </div>
        <div className="text-xs text-gray-500 mt-0.5">
          {narrator.hadith_count} hadis
        </div>
      </div>
      <ChevronRight className="w-4 h-4 text-amber-300 group-hover:text-amber-600 group-hover:translate-x-0.5 transition-all flex-shrink-0" />
    </Link>
  );
}

function NarratorsSkeleton() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
      {Array.from({ length: 9 }).map((_, i) => (
        <div key={i} className="h-14 rounded-xl bg-white/60 animate-pulse border border-amber-100" />
      ))}
    </div>
  );
}
