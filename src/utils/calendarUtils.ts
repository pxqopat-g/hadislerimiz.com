import type { ReligiousDate } from '../types/api';

export type ReligiousDateType = ReligiousDate['type'];

const EVENT_CLASS_SUFFIX: Record<ReligiousDateType, string> = {
  kandil: 'kandil',
  bayram: 'bayram',
  arefe: 'arefe',
  ramazan: 'ramazan',
  three_months: 'three-months',
  new_year: 'new-year',
  ashura: 'ashura',
};

export function getEventColor(type: ReligiousDateType): { bg: string; text: string; dot: string } {
  const key = type in EVENT_COLOR_KEYS ? type : 'default';
  const suffix = key === 'default' ? 'default' : EVENT_CLASS_SUFFIX[key];
  return {
    bg: `cal-ev-bg-${suffix}`,
    text: `cal-ev-text-${suffix}`,
    dot: `cal-ev-dot-${suffix}`,
  };
}

const EVENT_COLOR_KEYS = {
  kandil: true,
  bayram: true,
  arefe: true,
  ramazan: true,
  three_months: true,
  new_year: true,
  ashura: true,
} as const;

export function getTypeStyle(type: ReligiousDateType): string {
  const c = getEventColor(type);
  return `${c.bg} ${c.text}`;
}

export const RELIGIOUS_EVENT_LABELS: Record<ReligiousDateType, string> = {
  kandil: 'Kandil',
  bayram: 'Bayram',
  arefe: 'Arefe',
  ramazan: 'Ramazan',
  three_months: 'Üç aylar',
  new_year: 'Hicri yılbaşı',
  ashura: 'Aşure',
};

export interface EventColorHex {
  bg: string;
  text: string;
  dot: string;
  border: string;
}

const EVENT_COLOR_HEX: Record<ReligiousDateType | 'default', EventColorHex> = {
  kandil: { bg: '#fef3c7', text: '#92400e', dot: '#f59e0b', border: '#fcd34d' },
  bayram: { bg: '#dcfce7', text: '#166534', dot: '#22c55e', border: '#86efac' },
  arefe: { bg: '#dbeafe', text: '#1e40af', dot: '#3b82f6', border: '#93c5fd' },
  ramazan: { bg: '#ccfbf1', text: '#115e59', dot: '#14b8a6', border: '#5eead4' },
  three_months: { bg: '#f3e8ff', text: '#6b21a8', dot: '#a855f7', border: '#d8b4fe' },
  new_year: { bg: '#fee2e2', text: '#991b1b', dot: '#ef4444', border: '#fca5a5' },
  ashura: { bg: '#e0e7ff', text: '#3730a3', dot: '#6366f1', border: '#a5b4fc' },
  default: { bg: '#f3f4f6', text: '#374151', dot: '#6b7280', border: '#d1d5db' },
};

export function getEventColorHex(type: ReligiousDateType): EventColorHex {
  return EVENT_COLOR_HEX[type in EVENT_COLOR_KEYS ? type : 'default'];
}

export function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** MySQL zero-date ve boş değerleri geçersiz sayar. */
export function isValidGregorianDate(s?: string | null): boolean {
  if (!s) return false;
  const trimmed = s.trim();
  if (trimmed === '' || trimmed === '0000-00-00') return false;
  return /^\d{4}-\d{2}-\d{2}$/.test(trimmed);
}

export function resolveGregorianDate(event: ReligiousDate): string {
  if (isValidGregorianDate(event.start_date)) return event.start_date!;
  if (isValidGregorianDate(event.end_date)) return event.end_date!;
  if (isValidGregorianDate(event.gregorian_date)) return event.gregorian_date;
  return '1970-01-01';
}

export function resolveGregorianEndDate(event: ReligiousDate): string {
  if (isValidGregorianDate(event.end_date)) return event.end_date!;
  return resolveGregorianDate(event);
}

export function parseGregorianDate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function formatGregorianDate(s: string): string {
  if (!isValidGregorianDate(s)) return '—';
  return parseGregorianDate(s).toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function getEventStartEnd(event: ReligiousDate): { start: Date; end: Date } {
  const startStr = resolveGregorianDate(event);
  const endStr = resolveGregorianEndDate(event);
  return { start: parseGregorianDate(startStr), end: parseGregorianDate(endStr) };
}

export function eventCoversDay(event: ReligiousDate, day: Date): boolean {
  const key = toDateKey(day);
  const { start, end } = getEventStartEnd(event);
  const startKey = toDateKey(start);
  const endKey = toDateKey(end);
  return key >= startKey && key <= endKey;
}

export function getEventsForDay(day: Date, events: ReligiousDate[]): ReligiousDate[] {
  return events.filter((e) => eventCoversDay(e, day));
}

export function getCalendarDays(year: number, month: number): (Date | null)[] {
  const first = new Date(year, month, 1);
  const last = new Date(year, month + 1, 0);
  const startPad = (first.getDay() + 6) % 7;
  const days: (Date | null)[] = [];

  for (let i = 0; i < startPad; i++) days.push(null);
  for (let d = 1; d <= last.getDate(); d++) {
    days.push(new Date(year, month, d));
  }
  return days;
}

export const MONTH_NAMES_TR = [
  'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
  'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık',
];

export const WEEKDAY_NAMES_TR = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
