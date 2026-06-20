import React, { useEffect, useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import { useTodayReligiousEvents } from '../../hooks/useTodayReligiousEvents';
import { getCelebrationMessage, todayDateKey } from '../../constants/religiousDayMessages';

const DISMISS_KEY = 'hadislerimiz_bayram_banner_dismissed';

export function BayramSiteBanner() {
  const { isBayramDay, primaryEvent, loading } = useTodayReligiousEvents();
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (localStorage.getItem(`${DISMISS_KEY}_${todayDateKey()}`) === '1') {
      setDismissed(true);
    }
  }, []);

  if (loading || !isBayramDay || dismissed || !primaryEvent) return null;

  const dismiss = () => {
    localStorage.setItem(`${DISMISS_KEY}_${todayDateKey()}`, '1');
    setDismissed(true);
  };

  const message = getCelebrationMessage(primaryEvent);

  return (
    <div className="bg-gradient-to-r from-green-700 via-emerald-600 to-green-700 text-white shadow-md -mx-3 sm:-mx-6 lg:-mx-8 px-3 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto py-2 flex items-center gap-3">
        <Sparkles className="w-4 h-4 flex-shrink-0 text-green-100" aria-hidden />
        <p className="text-sm flex-1 min-w-0 truncate sm:whitespace-normal">
          <span className="font-semibold">{primaryEvent.name}</span>
          <span className="hidden sm:inline"> — </span>
          <span className="opacity-95">{message}</span>
        </p>
        <button
          type="button"
          onClick={dismiss}
          className="text-green-100 hover:text-white p-1 flex-shrink-0"
          aria-label="Kapat"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
