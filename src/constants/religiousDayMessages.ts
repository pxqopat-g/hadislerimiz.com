import type { ReligiousDateType } from '../utils/calendarUtils';

export const DEFAULT_CELEBRATION_MESSAGES: Record<ReligiousDateType, string> = {
  bayram: 'Bayramınız mübarek olsun. Bu mübarek günlerde sevdiklerinizle bir arada, huzur ve bereket dolu anlar geçirmenizi dileriz.',
  arefe: 'Arefeniz hayırlı olsun. Yarınki bayrama hazırlık gününüz mübarek olsun.',
  kandil: 'Kandiliniz mübarek olsun. Bu mübarek gecede dualarınızın kabul olması dileğiyle.',
  ramazan: 'Ramazan ayınız mübarek olsun. Bu mübarek ayda oruçlarınız ve ibadetleriniz kabul olsun.',
  three_months: 'Üç aylarınız mübarek olsun. Bu mübarek günlerde ibadetleriniz kabul olsun.',
  new_year: 'Hicri yılınız mübarek olsun.',
  ashura: 'Aşure gününüz mübarek olsun.',
};

export function getCelebrationMessage(event: {
  name: string;
  type: string;
  celebration_message?: string | null;
}): string {
  const custom = event.celebration_message?.trim();
  if (custom) return custom;

  const typeMessage = DEFAULT_CELEBRATION_MESSAGES[event.type as ReligiousDateType];
  if (typeMessage) return typeMessage;

  return `Bugün ${event.name}.`;
}

export function todayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
