import React, { useCallback, useEffect, useState } from 'react';
import { getReadingHistory } from '../../services/userService';
import type { ReadingHistoryItem } from '../../types/api';
import { HadithSummaryCard } from '../Hadith/HadithSummaryCard';
import { Pagination } from '../Hadiths/Pagination';
import { ExportMenu } from '../ExportMenu';
import { usePaginatedExport } from '../../hooks/usePaginatedExport';
import { hadithToPdfItem } from '../../utils/hadithPdfExport';

const PAGE_SIZE = 20;

function historyToExportRow(item: ReadingHistoryItem) {
  return {
    hadith_id: item.hadith.id,
    content: item.hadith.content,
    narrator: item.hadith.narrator,
    source: item.hadith.source ?? '',
    viewed_at: item.viewed_at,
  };
}

export function ReadingHistoryPanel() {
  const [history, setHistory] = useState<ReadingHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [count, setCount] = useState(0);

  useEffect(() => {
    setLoading(true);
    getReadingHistory(page, PAGE_SIZE)
      .then((data) => {
        setHistory(data.history);
        setCount(data.count);
      })
      .finally(() => setLoading(false));
  }, [page]);

  const fetchPage = useCallback(async (p: number, pageSize: number) => {
    const data = await getReadingHistory(p, pageSize);
    return {
      items: data.history.map(historyToExportRow),
      count: data.count,
    };
  }, []);

  const { exportAll, exporting } = usePaginatedExport({
    fetchPage,
    filenamePrefix: 'okuma_gecmisi',
    pdfTitle: 'Okuma Geçmişi',
    toPdfItems: (items) =>
      items.map((row) =>
        hadithToPdfItem({
          id: row.hadith_id as number,
          content: row.content as string,
          narrator: row.narrator as string,
          source: row.source as string,
        })
      ),
  });

  const totalPages = Math.max(1, Math.ceil(count / PAGE_SIZE));

  if (loading && history.length === 0) {
    return <p className="text-gray-600 text-sm">Yükleniyor...</p>;
  }

  if (count === 0) {
    return <p className="text-gray-600 text-sm">Henüz okuma geçmişiniz yok.</p>;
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
        {history.map((item) => (
          <HadithSummaryCard
            key={`${item.hadith.id}-${item.viewed_at}`}
            hadith={item.hadith}
            variant="compact"
            meta={
              <p className="text-xs text-gray-500 mt-2">
                {new Date(item.viewed_at).toLocaleString('tr-TR')}
              </p>
            }
          />
        ))}
      </ul>
      {totalPages > 1 && (
        <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
      )}
    </div>
  );
}
