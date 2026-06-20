import React, { useCallback, useEffect, useState } from 'react';
import { getFavorites } from '../../services/userService';
import type { HadithWithNarrator } from '../../types/api';
import { HadithSummaryCard } from '../Hadith/HadithSummaryCard';
import { Pagination } from '../Hadiths/Pagination';
import { ExportMenu } from '../ExportMenu';
import { usePaginatedExport } from '../../hooks/usePaginatedExport';
import { hadithToPdfItem } from '../../utils/hadithPdfExport';

const PAGE_SIZE = 20;

function hadithToExportRow(h: HadithWithNarrator) {
  return {
    id: h.id,
    content: h.content,
    narrator: h.narrator,
    source: h.source,
    category_name: h.category_name ?? '',
  };
}

export function FavoritesPanel() {
  const [hadiths, setHadiths] = useState<HadithWithNarrator[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [count, setCount] = useState(0);

  useEffect(() => {
    setLoading(true);
    getFavorites(page, PAGE_SIZE)
      .then((data) => {
        setHadiths(data.hadiths);
        setCount(data.count);
      })
      .finally(() => setLoading(false));
  }, [page]);

  const fetchPage = useCallback(async (p: number, pageSize: number) => {
    const data = await getFavorites(p, pageSize);
    return {
      items: data.hadiths.map(hadithToExportRow),
      count: data.count,
    };
  }, []);

  const { exportAll, exporting } = usePaginatedExport({
    fetchPage,
    filenamePrefix: 'favori_hadisler',
    pdfTitle: 'Favori Hadisler',
    toPdfItems: (items) => items.map((row) => hadithToPdfItem(row)),
  });

  const totalPages = Math.max(1, Math.ceil(count / PAGE_SIZE));

  if (loading && hadiths.length === 0) {
    return <p className="text-gray-600 text-sm">Yükleniyor...</p>;
  }

  if (count === 0) {
    return <p className="text-gray-600 text-sm">Henüz favori hadis eklemediniz.</p>;
  }

  return (
    <div>
      <div className="flex justify-end mb-4">
        <ExportMenu
          onExport={exportAll}
          className={exporting ? 'opacity-60 pointer-events-none' : ''}
        />
      </div>
      {exporting && (
        <p className="text-sm text-amber-700 mb-4">Dışa aktarılıyor...</p>
      )}
      <ul className="space-y-4">
        {hadiths.map((h) => (
          <HadithSummaryCard key={h.id} hadith={h} variant="compact" />
        ))}
      </ul>
      {totalPages > 1 && (
        <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
      )}
    </div>
  );
}
