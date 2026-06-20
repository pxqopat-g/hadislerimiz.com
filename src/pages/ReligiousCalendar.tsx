import React, { useState, useEffect } from 'react';
import { CalendarPlus } from 'lucide-react';
import { useSEO } from '../hooks/useSEO';
import { PageHeader } from '../components/PageHeader/PageHeader';
import { PageShell } from '../components/PageShell/PageShell';
import { YearSelector } from '../components/Calendar/YearSelector';
import { ExportMenu, PageActionBar, type CalendarExportFormat } from '../components/ExportMenu';
import { MonthCalendarView } from '../components/Calendar/MonthCalendarView';
import { YearGridCalendarView } from '../components/Calendar/YearGridCalendarView';
import { CalendarTableView } from '../components/Calendar/CalendarTableView';
import { SpecialDayBanner } from '../components/Calendar/SpecialDayBanner';
import { getReligiousDates, getAvailableYears, getIcalFeedUrl } from '../services/religiousDateService';
import { exportToCSV, exportToJSON, exportToTXT } from '../utils/exportUtils';
import {
  exportMonthCalendarPdf,
  exportYearCalendarPdf,
  printMonthCalendar,
  printYearCalendar,
} from '../utils/calendarPdfExport';
import type { ReligiousDate } from '../types/api';

type CalendarView = 'month' | 'year' | 'table';

export function ReligiousCalendar() {
  useSEO({
    title: 'Dini Günler ve Kandiller',
    description:
      'Yıllık İslami kandil günlerini, dini bayramları ve kutsal geceleri takvim üzerinde görüntüleyin.',
    canonical: '/dini-gunler',
  });

  const now = new Date();
  const [dates, setDates] = useState<ReligiousDate[]>([]);
  const [years, setYears] = useState<number[]>([]);
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [view, setView] = useState<CalendarView>('month');
  const [loading, setLoading] = useState(true);
  const [pdfExporting, setPdfExporting] = useState(false);

  useEffect(() => {
    getAvailableYears()
      .then(setYears)
      .catch(console.error);
  }, []);

  useEffect(() => {
    setLoading(true);
    getReligiousDates(selectedYear)
      .then(setDates)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [selectedYear]);

  useEffect(() => {
    if (selectedYear === new Date().getFullYear()) {
      setViewMonth(new Date().getMonth());
    } else {
      setViewMonth(0);
    }
  }, [selectedYear]);

  const handleExport = async (format: CalendarExportFormat) => {
    const filename = `dini_gunler_${selectedYear}`;
    if (format === 'ics') {
      window.open(getIcalFeedUrl(selectedYear), '_blank');
      return;
    }
    if (format === 'pdf') {
      if (pdfExporting) return;
      setPdfExporting(true);
      try {
        if (view === 'year') {
          await exportYearCalendarPdf(selectedYear, dates);
        } else {
          await exportMonthCalendarPdf(selectedYear, viewMonth, dates);
        }
      } finally {
        setPdfExporting(false);
      }
      return;
    }
    if (format === 'print') {
      if (view === 'year') {
        printYearCalendar(selectedYear, dates);
      } else {
        printMonthCalendar(selectedYear, viewMonth, dates);
      }
      return;
    }
    switch (format) {
      case 'csv':
        exportToCSV(dates, filename);
        break;
      case 'json':
        exportToJSON(dates, filename);
        break;
      case 'txt':
        exportToTXT(dates, filename);
        break;
    }
  };

  const subscribeUrl = getIcalFeedUrl(selectedYear).replace(/^https?:/, 'webcal:');

  const viewTabs: { id: CalendarView; label: string }[] = [
    { id: 'month', label: 'Takvim' },
    { id: 'year', label: 'Yıllık' },
    { id: 'table', label: 'Tablo' },
  ];

  const openMonthView = (month: number) => {
    setViewMonth(month);
    setView('month');
  };

  return (
    <PageShell variant="wide">
      <div className="text-center mb-6">
        <PageHeader title="Dini Günler Takvimi" className="mb-0" />
      </div>

      <SpecialDayBanner variant="compact" />

      <PageActionBar
        start={
          <div className="flex flex-wrap items-center gap-3">
            <YearSelector years={years} selectedYear={selectedYear} onYearChange={setSelectedYear} />
            <div className="theme-view-tabs flex rounded-lg border border-amber-100 overflow-hidden">
              {viewTabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setView(tab.id)}
                  className={`px-3 py-1.5 text-sm font-medium transition-colors ${
                    view === tab.id ? 'theme-view-tab-active' : 'theme-view-tab'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        }
        end={
          <div className="flex items-center gap-2">
            <a
              href={subscribeUrl}
              className="theme-export-trigger inline-flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium border border-amber-100 transition-colors"
            >
              <CalendarPlus className="w-4 h-4" />
              <span className="hidden sm:inline">Takvime Abone Ol</span>
              <span className="sm:hidden">Abone</span>
            </a>
            <ExportMenu
              variant="calendar"
              onExport={handleExport}
              calendarVisualView={view === 'table' ? undefined : view}
              pdfExporting={pdfExporting}
              className={pdfExporting ? 'opacity-60 pointer-events-none' : ''}
            />
          </div>
        }
      />

      {loading ? (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-amber-600 border-t-transparent" />
        </div>
      ) : (
        <>
          {view === 'month' && (
            <MonthCalendarView
              year={selectedYear}
              month={viewMonth}
              events={dates}
              onMonthChange={(y, m) => {
                setSelectedYear(y);
                setViewMonth(m);
              }}
            />
          )}
          {view === 'year' && (
            <YearGridCalendarView year={selectedYear} events={dates} onMonthSelect={openMonthView} />
          )}
          {view === 'table' && <CalendarTableView dates={dates} />}
        </>
      )}
    </PageShell>
  );
}
