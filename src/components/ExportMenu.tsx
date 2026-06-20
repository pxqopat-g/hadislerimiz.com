import React, { useState, useRef, useEffect } from 'react';
import {
  ChevronDown,
  Download,
  FileJson,
  FileSpreadsheet,
  FileText,
  Calendar,
  FileType,
  Printer,
} from 'lucide-react';

export type HadithExportFormat = 'csv' | 'json' | 'txt' | 'pdf';
export type CalendarExportFormat = 'csv' | 'json' | 'txt' | 'ics' | 'pdf' | 'print';
export type CalendarVisualView = 'month' | 'year';
export type GenericExportFormat = 'csv' | 'json' | 'txt';
export type ExportFormat = HadithExportFormat | CalendarExportFormat;

type ExportMenuProps =
  | {
      variant?: 'hadith';
      onExport: (format: HadithExportFormat) => void;
      className?: string;
    }
  | {
      variant: 'calendar';
      onExport: (format: CalendarExportFormat) => void;
      calendarVisualView?: CalendarVisualView;
      pdfExporting?: boolean;
      className?: string;
    }
  | {
      variant: 'generic';
      onExport: (format: GenericExportFormat) => void;
      className?: string;
    };

const hadithFormats = [
  { id: 'csv' as const, label: 'CSV olarak indir', icon: FileSpreadsheet },
  { id: 'json' as const, label: 'JSON olarak indir', icon: FileJson },
  { id: 'txt' as const, label: 'TXT olarak indir', icon: FileText },
  { id: 'pdf' as const, label: 'PDF olarak indir', icon: FileType },
];

const calendarDataFormats = [
  { id: 'csv' as const, label: 'CSV olarak indir', icon: FileSpreadsheet },
  { id: 'json' as const, label: 'JSON olarak indir', icon: FileJson },
  { id: 'txt' as const, label: 'TXT olarak indir', icon: FileText },
  { id: 'ics' as const, label: 'ICS (Takvim) indir', icon: Calendar },
];

const calendarVisualFormats: Record<
  CalendarVisualView,
  { id: 'pdf' | 'print'; label: string; icon: typeof FileType }[]
> = {
  month: [
    { id: 'pdf', label: 'PDF olarak indir (aylık takvim)', icon: FileType },
    { id: 'print', label: 'Yazdır (aylık takvim)', icon: Printer },
  ],
  year: [
    { id: 'pdf', label: 'PDF olarak indir (yıllık takvim)', icon: FileType },
    { id: 'print', label: 'Yazdır (yıllık takvim)', icon: Printer },
  ],
};

const genericFormats = [
  { id: 'csv' as const, label: 'CSV olarak indir', icon: FileSpreadsheet },
  { id: 'json' as const, label: 'JSON olarak indir', icon: FileJson },
  { id: 'txt' as const, label: 'TXT olarak indir', icon: FileText },
];

export function ExportMenu(props: ExportMenuProps) {
  const { className = '' } = props;
  const variant = props.variant ?? 'hadith';
  const pdfExporting = props.variant === 'calendar' ? props.pdfExporting : false;

  const formats =
    variant === 'calendar'
      ? [
          ...calendarDataFormats,
          ...(props.calendarVisualView ? calendarVisualFormats[props.calendarVisualView] : []),
        ]
      : variant === 'generic'
        ? genericFormats
        : hadithFormats;

  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div
      className={`theme-export-menu relative inline-flex rounded-xl border border-amber-100 bg-white/90 shadow-sm ${className}`}
      ref={menuRef}
    >
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="theme-export-trigger inline-flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium text-amber-800 hover:bg-amber-50 transition-colors"
        aria-label="Dışa aktar"
        aria-expanded={isOpen}
        aria-haspopup="menu"
      >
        <Download className="w-4 h-4 flex-shrink-0" />
        <span>Dışa Aktar</span>
        <ChevronDown
          className={`w-4 h-4 flex-shrink-0 text-amber-600/70 transition-transform ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {isOpen && (
        <div
          className="absolute right-0 top-full mt-2 w-52 bg-white rounded-xl border border-amber-100 shadow-lg py-1 z-20"
          role="menu"
        >
          {formats.map(({ id, label, icon: Icon }) => {
            const isPdfBusy = id === 'pdf' && pdfExporting;
            return (
            <button
              key={id}
              type="button"
              role="menuitem"
              disabled={isPdfBusy}
              onClick={() => {
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                (props.onExport as (format: any) => void)(id);
                setIsOpen(false);
              }}
              className="w-full px-4 py-2.5 text-left text-sm text-gray-700 hover:bg-amber-50 flex items-center gap-2.5 disabled:opacity-60 disabled:pointer-events-none"
            >
              <Icon className="w-4 h-4 text-amber-600 flex-shrink-0" />
              {isPdfBusy ? 'PDF hazırlanıyor…' : label}
            </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/** Sayfa başlığı altında sağa hizalı dışa aktarma alanı */
export function ExportMenuRow({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex justify-end mb-6 -mt-2">
      {children}
    </div>
  );
}

/** Filtre + dışa aktarma için yumuşak kenarlı araç çubuğu */
export function PageActionBar({
  start,
  end,
}: {
  start?: React.ReactNode;
  end?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-8 theme-page-toolbar rounded-2xl border border-amber-100 bg-white/80 px-4 py-3 shadow-sm">
      <div className="min-w-0">{start}</div>
      <div className="flex-shrink-0">{end}</div>
    </div>
  );
}
