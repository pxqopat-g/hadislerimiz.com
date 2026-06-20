import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { ReligiousDate } from '../../types/api';
import {
  getCalendarDays,
  getEventsForDay,
  getEventColor,
  MONTH_NAMES_TR,
  WEEKDAY_NAMES_TR,
  toDateKey,
} from '../../utils/calendarUtils';

interface MonthCalendarViewProps {
  year: number;
  month: number;
  events: ReligiousDate[];
  onMonthChange: (year: number, month: number) => void;
}

export function MonthCalendarView({ year, month, events, onMonthChange }: MonthCalendarViewProps) {
  const days = getCalendarDays(year, month);
  const today = new Date();
  const todayKey = toDateKey(today);

  const prev = () => {
    if (month === 0) onMonthChange(year - 1, 11);
    else onMonthChange(year, month - 1);
  };

  const next = () => {
    if (month === 11) onMonthChange(year + 1, 0);
    else onMonthChange(year, month + 1);
  };

  return (
    <div className="theme-panel rounded-xl shadow-lg p-6">
      <div className="theme-welcome-banner mb-6">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={prev}
            className="theme-btn-soft p-2 rounded-lg"
            aria-label="Önceki ay"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h2 className="text-xl font-islamic font-semibold text-gray-900 text-center">
            {MONTH_NAMES_TR[month]} {year}
          </h2>
          <button
            type="button"
            onClick={next}
            className="theme-btn-soft p-2 rounded-lg"
            aria-label="Sonraki ay"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 mb-2">
        {WEEKDAY_NAMES_TR.map((d) => (
          <div key={d} className="text-center text-xs font-medium text-gray-500 py-2">
            {d}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {days.map((day, i) => {
          if (!day) {
            return <div key={`empty-${i}`} className="min-h-[4.5rem]" />;
          }
          const key = toDateKey(day);
          const dayEvents = getEventsForDay(day, events);
          const isToday = key === todayKey;
          const hasEvent = dayEvents.length > 0;

          return (
            <div
              key={key}
              className={`min-h-[4.5rem] rounded-lg border p-1 cal-day ${
                isToday ? `cal-day-today${hasEvent ? ' cal-day-today--has-event' : ''}` : ''
              } ${hasEvent ? getEventColor(dayEvents[0].type).bg : ''}`}
            >
              <div className={`text-xs font-medium mb-1 ${isToday ? 'cal-day-today-num' : 'text-gray-700'}`}>
                {day.getDate()}
              </div>
              <div className="space-y-0.5">
                {dayEvents.slice(0, 2).map((ev) => (
                  <p
                    key={ev.id}
                    className={`text-[10px] leading-tight truncate px-1 rounded ${getEventColor(ev.type).text}`}
                    title={ev.name}
                  >
                    {ev.name}
                  </p>
                ))}
                {dayEvents.length > 2 && (
                  <p className="text-[10px] text-gray-500">+{dayEvents.length - 2}</p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
