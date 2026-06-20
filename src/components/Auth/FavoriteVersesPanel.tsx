import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getFavoriteVerses } from '../../services/quranUserService';
import type { FavoriteVerse } from '../../types/quran';
import { Pagination } from '../Hadiths/Pagination';
import { ExportMenu } from '../ExportMenu';
import { usePaginatedExport } from '../../hooks/usePaginatedExport';

const PAGE_SIZE = 20;

function verseToExportRow(v: FavoriteVerse) {
  return {
    sure: v.surah_name,
    ayet: v.number,
    arapca: v.arabic,
    turkce: v.translation,
    favorited_at: v.favorited_at,
  };
}

export function FavoriteVersesPanel() {
  const [verses, setVerses] = useState<FavoriteVerse[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [count, setCount] = useState(0);

  useEffect(() => {
    setLoading(true);
    getFavoriteVerses(page, PAGE_SIZE)
      .then((data) => {
        setVerses(data.verses);
        setCount(data.count);
      })
      .finally(() => setLoading(false));
  }, [page]);

  const fetchPage = useCallback(async (p: number, pageSize: number) => {
    const data = await getFavoriteVerses(p, pageSize);
    return {
      items: data.verses.map(verseToExportRow),
      count: data.count,
    };
  }, []);

  const { exportAll, exporting } = usePaginatedExport({
    fetchPage,
    filenamePrefix: 'favori_ayetler',
  });

  const totalPages = Math.max(1, Math.ceil(count / PAGE_SIZE));

  if (loading && verses.length === 0) {
    return <p className="text-gray-600 text-sm">Yükleniyor...</p>;
  }

  if (count === 0) {
    return <p className="text-gray-600 text-sm">Henüz favori ayet eklemediniz.</p>;
  }

  return (
    <div>
      <div className="flex justify-end mb-4">
        <ExportMenu variant="generic" onExport={exportAll} className={exporting ? 'opacity-60 pointer-events-none' : ''} />
      </div>
      {exporting && (
        <p className="text-sm text-amber-700 mb-4">Dışa aktarılıyor...</p>
      )}
      <ul className="space-y-3">
        {verses.map((v) => (
          <li
            key={v.id}
            className="theme-favorite-verse-card p-4"
          >
            <Link
              to="/kuran"
              state={{ surahId: v.surah_id }}
              className="block group"
            >
              <div className="flex items-baseline justify-between gap-2 mb-2">
                <span className="font-islamic font-medium theme-quran-title">
                  {v.surah_name} — {v.number}. Ayet
                </span>
                <span className="text-xs text-gray-500 flex-shrink-0">
                  {new Date(v.favorited_at).toLocaleDateString('tr-TR')}
                </span>
              </div>
              <p
                className="text-lg font-quran theme-quran-arabic leading-relaxed text-right line-clamp-2"
                dir="rtl"
              >
                {v.arabic}
              </p>
              {v.translation && (
                <>
                  <div className="flex justify-start my-2">
                    <span className="theme-verse-divider" />
                  </div>
                  <p className="theme-quran-translation text-sm leading-relaxed line-clamp-3">
                    {v.translation}
                  </p>
                </>
              )}
            </Link>
          </li>
        ))}
      </ul>
      {totalPages > 1 && (
        <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
      )}
    </div>
  );
}
