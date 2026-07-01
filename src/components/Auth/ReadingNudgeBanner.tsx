import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { X, BookOpen } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { getUserStats } from '../../services/userService';

const DISMISS_KEY = 'hadislerimiz_nudge_dismissed';

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

interface ReadingNudgeBannerProps {
  variant?: 'home' | 'profile';
}

export function ReadingNudgeBanner({ variant = 'home' }: ReadingNudgeBannerProps) {
  const { user, loading } = useAuth();
  const [readToday, setReadToday] = useState<number | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (localStorage.getItem(`${DISMISS_KEY}_${todayKey()}`) === '1') {
      setDismissed(true);
    }
  }, []);

  useEffect(() => {
    if (!user) {
      setReadToday(null);
      return;
    }
    getUserStats()
      .then((s) => setReadToday(s.read_today))
      .catch(() => setReadToday(0));
  }, [user]);

  if (loading || dismissed) return null;

  const dismiss = () => {
    localStorage.setItem(`${DISMISS_KEY}_${todayKey()}`, '1');
    setDismissed(true);
  };

  if (!user) {
    if (variant !== 'home') return null;
    return (
      <div className="theme-reading-nudge-guest mb-8 px-4 py-3 flex items-center justify-between gap-4">
        <p className="theme-reading-nudge-guest-text">
          Hadis okuma ilerlemenizi takip etmek için lütfen{' '}
          <Link to="/giris" className="theme-reading-nudge-guest-link">
            ücretsiz kayıt olun
          </Link>
          .{' '}
          <Link to="/sss#stats" className="theme-reading-nudge-guest-link">
            (İlerleme kaydı nedir?)
          </Link>
        </p>
        <button
          type="button"
          onClick={dismiss}
          className="theme-reading-nudge-guest-dismiss"
          aria-label="Kapat"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    );
  }

  if (readToday === null) return null;

  const message =
    readToday === 0 ? (
      <>
        Bugün henüz hadis okumadınız.{' '}
        <Link to="/hadisler" className="font-semibold underline hover:text-amber-950">
          Hemen okuyun
        </Link>
      </>
    ) : (
      <>
        Tebrikler! Bugün <strong>{readToday}</strong> hadis okudunuz. İstatistiğiniz ilerliyor.
      </>
    );

  return (
    <div className="mb-6 bg-white border border-amber-200 rounded-xl px-4 py-3 flex items-start gap-3 shadow-sm">
      <BookOpen className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
      <p className="text-sm text-gray-700 flex-1">{message}</p>
      <button type="button" onClick={dismiss} className="text-gray-400 hover:text-gray-600 p-1" aria-label="Kapat">
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
