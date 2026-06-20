import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { getTodayReligiousEvents } from '../services/religiousDateService';
import { todayDateKey } from '../constants/religiousDayMessages';
import type { ReligiousDate } from '../types/api';

interface TodayReligiousEventsContextValue {
  events: ReligiousDate[];
  loading: boolean;
  isSpecialDay: boolean;
  isBayramDay: boolean;
  primaryEvent: ReligiousDate | null;
}

const TodayReligiousEventsContext = createContext<TodayReligiousEventsContextValue>({
  events: [],
  loading: true,
  isSpecialDay: false,
  isBayramDay: false,
  primaryEvent: null,
});

const TYPE_PRIORITY: Record<string, number> = {
  bayram: 0,
  arefe: 1,
  kandil: 2,
  ramazan: 3,
  ashura: 4,
  new_year: 5,
  three_months: 6,
};

function pickPrimaryEvent(events: ReligiousDate[]): ReligiousDate | null {
  if (events.length === 0) return null;
  return [...events].sort((a, b) => {
    const pa = TYPE_PRIORITY[a.type] ?? 99;
    const pb = TYPE_PRIORITY[b.type] ?? 99;
    if (pa !== pb) return pa - pb;
    return a.name.localeCompare(b.name, 'tr');
  })[0];
}

export function TodayReligiousEventsProvider({ children }: { children: React.ReactNode }) {
  const [events, setEvents] = useState<ReligiousDate[]>([]);
  const [loading, setLoading] = useState(true);
  const fetchedDateRef = useRef<string | null>(null);

  const fetchToday = (force = false) => {
    const today = todayDateKey();
    if (!force && fetchedDateRef.current === today) {
      return;
    }

    getTodayReligiousEvents()
      .then((data) => {
        fetchedDateRef.current = today;
        setEvents(data.events);
      })
      .catch(() => setEvents([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchToday(true);

    let midnightTimer: ReturnType<typeof setTimeout>;

    const scheduleMidnightRefresh = () => {
      const now = new Date();
      const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      midnightTimer = setTimeout(() => {
        fetchToday(true);
        scheduleMidnightRefresh();
      }, next.getTime() - now.getTime());
    };

    scheduleMidnightRefresh();

    const onVisibility = () => {
      if (document.visibilityState === 'visible' && fetchedDateRef.current !== todayDateKey()) {
        fetchToday(true);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      clearTimeout(midnightTimer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const value = useMemo(() => {
    const isBayramDay = events.some((e) => e.type === 'bayram');
    const isSpecialDay = events.length > 0;
    const primaryEvent = pickPrimaryEvent(events);
    return { events, loading, isSpecialDay, isBayramDay, primaryEvent };
  }, [events, loading]);

  return (
    <TodayReligiousEventsContext.Provider value={value}>{children}</TodayReligiousEventsContext.Provider>
  );
}

export function useTodayReligiousEvents(): TodayReligiousEventsContextValue {
  return useContext(TodayReligiousEventsContext);
}
