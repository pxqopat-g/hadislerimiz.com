import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, Sparkles, X } from 'lucide-react';
import { useTodayReligiousEvents } from '../../hooks/useTodayReligiousEvents';
import { getCelebrationMessage, todayDateKey } from '../../constants/religiousDayMessages';
import { getEventColor } from '../../utils/calendarUtils';
import type { ReligiousDate } from '../../types/api';

const DISMISS_KEY = 'hadislerimiz_special_day_dismissed';

interface SpecialDayBannerProps {
  variant?: 'default' | 'compact';
}

function eventStyles(event: ReligiousDate, isBayram: boolean) {
  const colors = getEventColor(event.type as Parameters<typeof getEventColor>[0]);
  if (isBayram) {
    return {
      container: 'bg-gradient-to-br from-green-50 to-emerald-50 border-green-200 shadow-md',
      badge: `${colors.bg} ${colors.text}`,
      icon: 'text-green-600',
      link: 'text-green-700 hover:text-green-900',
    };
  }
  return {
    container: `bg-white border-amber-200 shadow-sm`,
    badge: `${colors.bg} ${colors.text}`,
    icon: 'text-amber-600',
    link: 'text-amber-700 hover:text-amber-900',
  };
}

export function SpecialDayBanner({ variant = 'default' }: SpecialDayBannerProps) {
  const { isSpecialDay, isBayramDay, primaryEvent, loading } = useTodayReligiousEvents();
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (localStorage.getItem(`${DISMISS_KEY}_${todayDateKey()}`) === '1') {
      setDismissed(true);
    }
  }, []);

  if (loading || !isSpecialDay || dismissed || !primaryEvent) return null;

  const dismiss = () => {
    localStorage.setItem(`${DISMISS_KEY}_${todayDateKey()}`, '1');
    setDismissed(true);
  };

  const message = getCelebrationMessage(primaryEvent);
  const styles = eventStyles(primaryEvent, isBayramDay);
  const hijri = primaryEvent.hijri_date ?? primaryEvent.hijri_start;
  const isCompact = variant === 'compact';

  return (
    <div
      className={`relative rounded-xl border px-4 py-4 flex gap-3 ${styles.container} ${
        isCompact ? 'mb-6' : 'mb-8'
      } ${isBayramDay && !isCompact ? 'md:px-6 md:py-5' : ''}`}
    >
      <div className={`flex-shrink-0 mt-0.5 ${styles.icon}`}>
        {isBayramDay ? <Sparkles className="w-6 h-6" /> : <CalendarDays className="w-5 h-5" />}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-2 mb-1">
          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${styles.badge}`}>
            {primaryEvent.name}
          </span>
          {hijri && <span className="text-xs text-gray-500">{hijri}</span>}
        </div>
        <p className={`text-gray-700 ${isBayramDay && !isCompact ? 'text-base md:text-lg' : 'text-sm'}`}>
          {message}
        </p>
        <Link to="/dini-gunler" className={`inline-block mt-2 text-sm font-medium underline ${styles.link}`}>
          Dini günler takvimine git
        </Link>
      </div>
      <button
        type="button"
        onClick={dismiss}
        className="text-gray-400 hover:text-gray-600 p-1 flex-shrink-0 self-start"
        aria-label="Kapat"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
