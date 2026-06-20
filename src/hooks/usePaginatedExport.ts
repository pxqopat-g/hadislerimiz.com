import { useState, useCallback } from 'react';
import { exportToCSV, exportToJSON, exportToTXT } from '../utils/exportUtils';
import { exportHadithsToPDF, type HadithPdfItem } from '../utils/hadithPdfExport';
import type { HadithExportFormat } from '../components/ExportMenu';

interface UsePaginatedExportOptions<T> {
  fetchPage: (page: number, pageSize: number) => Promise<{ items: T[]; count: number }>;
  filenamePrefix: string;
  pageSize?: number;
  toPdfItems?: (items: T[]) => HadithPdfItem[];
  pdfTitle?: string;
}

export function usePaginatedExport<T extends Record<string, unknown>>({
  fetchPage,
  filenamePrefix,
  pageSize = 100,
  toPdfItems,
  pdfTitle,
}: UsePaginatedExportOptions<T>) {
  const [exporting, setExporting] = useState(false);

  const exportAll = useCallback(
    async (format: HadithExportFormat) => {
      setExporting(true);
      try {
        const first = await fetchPage(1, pageSize);
        const all: T[] = [...first.items];
        const totalPages = Math.ceil(first.count / pageSize);

        for (let page = 2; page <= totalPages; page++) {
          const next = await fetchPage(page, pageSize);
          all.push(...next.items);
        }

        const date = new Date().toISOString().slice(0, 10);
        const filename = `${filenamePrefix}_${date}`;

        if (format === 'csv') exportToCSV(all, filename);
        else if (format === 'json') exportToJSON(all, filename);
        else if (format === 'txt') exportToTXT(all, filename);
        else if (format === 'pdf' && toPdfItems) {
          await exportHadithsToPDF(toPdfItems(all), filename, { title: pdfTitle ?? filenamePrefix.replace(/_/g, ' ') });
        }
      } finally {
        setExporting(false);
      }
    },
    [fetchPage, filenamePrefix, pageSize, pdfTitle, toPdfItems]
  );

  return { exportAll, exporting };
}
