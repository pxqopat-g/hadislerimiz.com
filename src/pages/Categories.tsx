import React, { useEffect, useState, useCallback, useRef } from 'react';
import { BookOpen } from 'lucide-react';
import { PageHeader } from '../components/PageHeader/PageHeader';
import { PageShell } from '../components/PageShell/PageShell';
import { AlphabetFilterPanel } from '../components/Filters/AlphabetFilterPanel';
import { CategoryCard, CategoryCardSkeleton } from '../components/Categories/CategoryCard';
import { getCategoriesGrouped } from '../services/categoryService';
import type { CategoryGroup } from '../services/categoryService';
import { useSEO } from '../hooks/useSEO';

export function Categories() {
  useSEO({
    title: 'Kategoriler',
    description: 'Hadis-i şerifleri konularına göre inceleyin. Namaz, oruç, ahlak, ticaret ve daha pek çok konuda hadisler kategorize edilmiş şekilde sunulmaktadır.',
    canonical: '/kategoriler',
  });

  const [groups, setGroups] = useState<CategoryGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeLetter, setActiveLetter] = useState('');
  const [total, setTotal] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const searchTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [debouncedSearch, setDebouncedSearch] = useState('');

  useEffect(() => {
    if (searchTimeout.current) clearTimeout(searchTimeout.current);
    searchTimeout.current = setTimeout(() => {
      setDebouncedSearch(search);
    }, 300);
    return () => {
      if (searchTimeout.current) clearTimeout(searchTimeout.current);
    };
  }, [search]);

  const loadCategories = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const { groups: data, total: count } = await getCategoriesGrouped(
        debouncedSearch,
        debouncedSearch ? '' : activeLetter
      );
      const sorted = [...data]
        .sort((a, b) => a.name.localeCompare(b.name, 'tr'))
        .map((group) => ({
          ...group,
          children: [...(group.children ?? [])].sort((a, b) =>
            a.name.localeCompare(b.name, 'tr')
          ),
        }));
      setGroups(sorted);
      setTotal(count);
    } catch {
      setError('Kategoriler yüklenirken bir hata oluştu.');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, activeLetter]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const handleLetterClick = (letter: string) => {
    setSearch('');
    setDebouncedSearch('');
    setActiveLetter(prev => prev === letter ? '' : letter);
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
    if (e.target.value) setActiveLetter('');
  };

  const clearSearch = () => {
    setSearch('');
    setDebouncedSearch('');
  };

  const isFiltered = !!(debouncedSearch || activeLetter);

  return (
    <PageShell variant="wide">
        <PageHeader
          title="Kategoriler"
          subtitle={
            total > 0 ? (
              <>Toplam <span className="font-semibold text-amber-700">{total}</span> kategori bulunmaktadır.</>
            ) : (
              'Tüm hadis konularına göz atın.'
            )
          }
        />

        <AlphabetFilterPanel
          search={search}
          activeLetter={activeLetter}
          searchPlaceholder="Kategori ara..."
          onSearchChange={(v) => {
            setSearch(v);
            if (v) setActiveLetter('');
          }}
          onClearSearch={clearSearch}
          onLetterClick={handleLetterClick}
          onClearLetter={() => setActiveLetter('')}
        />

        {error && (
          <div className="bg-red-50 text-red-600 p-4 rounded-xl mb-6 text-sm">
            {error}
          </div>
        )}

        {!loading && groups.length === 0 && (
          <div className="flex flex-col items-center justify-center py-24 gap-4">
            <div className="w-16 h-16 rounded-2xl bg-amber-50 flex items-center justify-center">
              <BookOpen className="w-8 h-8 text-amber-300" />
            </div>
            <p className="text-gray-500 text-sm">Sonuç bulunamadı.</p>
            {isFiltered && (
              <button
                onClick={() => { clearSearch(); setActiveLetter(''); }}
                className="text-amber-600 text-sm font-medium hover:underline"
              >
                Filtreleri temizle
              </button>
            )}
          </div>
        )}

        {loading ? (
          <div className="space-y-10">
            {Array.from({ length: 3 }).map((_, gi) => (
              <div key={gi}>
                <div className="h-6 bg-amber-100 rounded-lg w-48 mb-4 animate-pulse" />
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <CategoryCardSkeleton key={i} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-10">
            {groups.map((group) => (
              <section key={group.id}>
                <div className="flex items-center gap-3 mb-4">
                  <h2 className="text-lg font-islamic font-bold text-amber-800 leading-tight">
                    {group.name}
                  </h2>
                  {group.hadith_count > 0 && (
                    <span className="inline-flex items-center text-xs font-medium px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">
                      {group.hadith_count} hadis
                    </span>
                  )}
                  <div className="flex-1 h-px bg-amber-100" />
                </div>
                {(group.children ?? []).length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                    {(group.children ?? []).map((category) => (
                      <CategoryCard
                        key={category.id}
                        category={category}
                        hadithCount={category.hadith_count}
                      />
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-400 italic">Bu kategoride alt kategori bulunmuyor.</p>
                )}
              </section>
            ))}
          </div>
        )}
    </PageShell>
  );
}
