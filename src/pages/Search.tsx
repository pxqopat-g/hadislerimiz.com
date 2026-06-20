import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useSEO } from '../hooks/useSEO';
import { PageHeader } from '../components/PageHeader/PageHeader';
import { PageShell } from '../components/PageShell/PageShell';
import { SearchField } from '../components/Search/SearchField';
import { HadithList } from '../components/Hadiths/HadithList';
import { Pagination } from '../components/Hadiths/Pagination';
import { searchHadiths } from '../services/hadith/searchHadiths';
import type { HadithWithNarrator } from '../types/api';

const PAGE_SIZE = 10;

export function Search() {
  const [searchParams] = useSearchParams();
  const query = searchParams.get('q') || '';

  useSEO({
    title: query ? `"${query}" için arama sonuçları` : 'Hadis Ara',
    description: query
      ? `"${query}" için hadis arama sonuçları.`
      : 'Hadis-i şerifler arasında arama yapın. Konu, metin veya raviye göre hadis bulun.',
    canonical: '/arama',
    noindex: true,
  });

  const [hadiths, setHadiths] = useState<HadithWithNarrator[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const performSearch = async () => {
      if (!query) {
        setHadiths([]);
        setTotalPages(1);
        return;
      }

      try {
        setLoading(true);
        const { hadiths: results, count } = await searchHadiths(query, currentPage, PAGE_SIZE);
        setHadiths(results);
        setTotalPages(Math.ceil(count / PAGE_SIZE));
      } catch (error) {
        console.error('Search failed:', error);
      } finally {
        setLoading(false);
      }
    };

    performSearch();
  }, [query, currentPage]);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <PageShell>
        <PageHeader title="Hadis Ara" />

        <SearchField 
          initialQuery={query} 
          className="mb-8"
        />

        {query && (
          <p className="text-amber-600 mb-6">
            "{query}" için {hadiths.length} sonuç bulundu
          </p>
        )}

        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-amber-600 border-t-transparent"></div>
          </div>
        ) : !query ? (
          <div className="bg-amber-50 text-amber-600 p-4 rounded-lg">
            Arama yapmak için yukarıdaki arama kutusunu kullanın.
          </div>
        ) : hadiths.length === 0 ? (
          <div className="bg-amber-50 text-amber-600 p-4 rounded-lg">
            Aramanız için sonuç bulunamadı.
          </div>
        ) : (
          <>
            <HadithList hadiths={hadiths} />
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={handlePageChange}
            />
          </>
        )}
    </PageShell>
  );
}