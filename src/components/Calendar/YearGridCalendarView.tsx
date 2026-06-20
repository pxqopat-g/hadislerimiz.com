import React from 'react';
import { Info } from 'lucide-react';
import type { ReligiousDate } from '../../types/api';
import {
  getCalendarDays,
  getEventsForDay,
  getEventColor,
  MONTH_NAMES_TR,
  RELIGIOUS_EVENT_LABELS,
  toDateKey,
} from '../../utils/calendarUtils';

interface YearGridCalendarViewProps {
  year: number;
  events: ReligiousDate[];
  onMonthSelect: (month: number) => void;
}

function MiniMonth({
  year,
  month,
  events,
  onSelect,
}: {
  year: number;
  month: number;
  events: ReligiousDate[];
  onSelect: (month: number) => void;
}) {
  const days = getCalendarDays(year, month);

  return (
    <button
      type="button"
      onClick={() => onSelect(month)}
      className="cal-mini-month group w-full text-left rounded-lg p-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/60"
      aria-label={`${MONTH_NAMES_TR[month]} ${year} — aylık takvimde aç`}
    >
      <h3 className="cal-mini-month-title text-sm font-islamic font-semibold mb-2 text-center transition-colors">
        {MONTH_NAMES_TR[month]}
      </h3>
      <div className="grid grid-cols-7 gap-px">
        {days.map((day, i) => {
          if (!day) {
            return <div key={`e-${i}`} className="h-4" />;
          }
          const dayEvents = getEventsForDay(day, events);
          const dotClass = dayEvents.length > 0 ? getEventColor(dayEvents[0].type).dot : '';

          return (
            <div
              key={toDateKey(day)}
              className="h-4 flex items-center justify-center pointer-events-none"
              title={dayEvents.map((e) => e.name).join(', ')}
            >
              <span
                className={`cal-ev-dot ${dotClass} ${dayEvents.length === 0 ? 'opacity-0' : ''}`}
              />
            </div>
          );
        })}
      </div>
    </button>
  );
}

const LEGEND_TYPES = ['kandil', 'bayram', 'ramazan', 'arefe'] as const;

export function YearGridCalendarView({ year, events, onMonthSelect }: YearGridCalendarViewProps) {
  return (
    <div className="theme-panel rounded-xl shadow-lg p-6">
      <div className="theme-welcome-banner mb-6">
        <h2 className="text-xl font-islamic font-semibold text-gray-900 text-center">
          {year} Yılı
        </h2>
      </div>

      <div className="cal-year-info flex items-start gap-2 text-sm mb-6 max-w-2xl mx-auto">
        <Info className="w-4 h-4 flex-shrink-0 mt-0.5 opacity-70" aria-hidden="true" />
        <p>
          Bu görünüm yıl genelinde dini günleri özetler. Bir aya tıklayarak o ayın takvimini açabilir;
          tarih ve açıklamalar için Takvim veya Tablo sekmesine geçebilirsiniz.
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {Array.from({ length: 12 }, (_, m) => (
          <MiniMonth key={m} year={year} month={m} events={events} onSelect={onMonthSelect} />
        ))}
      </div>
      <div className="flex flex-wrap gap-3 mt-6 justify-center text-xs">
        {LEGEND_TYPES.map((type) => (
          <span
            key={type}
            className={`cal-ev-legend inline-flex items-center gap-1.5 px-2 py-1 rounded-full ${getEventColor(type).bg} ${getEventColor(type).text}`}
          >
            <span className={`cal-ev-dot ${getEventColor(type).dot}`} />
            {RELIGIOUS_EVENT_LABELS[type]}
          </span>
        ))}
      </div>
    </div>
  );
}
