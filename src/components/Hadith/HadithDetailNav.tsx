import React, { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { HadithNavigation } from '../../services/hadith/categoryHadiths';

interface HadithDetailNavProps {
  navigation: HadithNavigation | null;
  currentId: number;
}

export function HadithDetailNav({ navigation, currentId }: HadithDetailNavProps) {
  const navigate = useNavigate();

  useEffect(() => {
    if (!navigation) return;

    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'ArrowLeft' && navigation.prev_id) {
        e.preventDefault();
        navigate(`/hadisler/${navigation.prev_id}`);
      } else if (e.key === 'ArrowRight' && navigation.next_id) {
        e.preventDefault();
        navigate(`/hadisler/${navigation.next_id}`);
      }
    };

    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navigation, navigate]);

  if (!navigation) return null;

  const { prev_id, next_id, position, total } = navigation;

  return (
    <nav
      aria-label="Hadis gezinme"
      className="hadith-nav-bar flex items-center justify-between gap-3 mb-6 px-4 py-3 bg-white rounded-xl shadow border border-amber-100"
    >
      {prev_id ? (
        <Link
          to={`/hadisler/${prev_id}`}
          className="hadith-nav-btn inline-flex items-center gap-1 px-3 py-2 rounded-lg text-amber-700 hover:bg-amber-50 hover:text-amber-800 transition-colors"
          aria-label={`Önceki hadis (#${prev_id})`}
        >
          <ChevronLeft className="w-5 h-5" />
          <span className="hidden sm:inline text-sm font-medium">Önceki</span>
        </Link>
      ) : (
        <span
          className="hadith-nav-btn inline-flex items-center gap-1 px-3 py-2 rounded-lg text-gray-300 cursor-not-allowed"
          aria-disabled="true"
        >
          <ChevronLeft className="w-5 h-5" />
          <span className="hidden sm:inline text-sm font-medium">Önceki</span>
        </span>
      )}

      <div className="hadith-nav-counter text-center min-w-0">
        <p className="text-sm text-gray-600">
          <span className="hadith-nav-position font-semibold text-amber-700 tabular-nums">
            {position.toLocaleString('tr-TR')}
          </span>
          <span className="mx-1 text-gray-400">/</span>
          <span className="tabular-nums">{total.toLocaleString('tr-TR')}</span>
        </p>
        <p className="text-xs text-gray-500 mt-0.5">
          Hadis #{currentId.toLocaleString('tr-TR')}
        </p>
      </div>

      {next_id ? (
        <Link
          to={`/hadisler/${next_id}`}
          className="hadith-nav-btn inline-flex items-center gap-1 px-3 py-2 rounded-lg text-amber-700 hover:bg-amber-50 hover:text-amber-800 transition-colors"
          aria-label={`Sonraki hadis (#${next_id})`}
        >
          <span className="hidden sm:inline text-sm font-medium">Sonraki</span>
          <ChevronRight className="w-5 h-5" />
        </Link>
      ) : (
        <span
          className="hadith-nav-btn inline-flex items-center gap-1 px-3 py-2 rounded-lg text-gray-300 cursor-not-allowed"
          aria-disabled="true"
        >
          <span className="hidden sm:inline text-sm font-medium">Sonraki</span>
          <ChevronRight className="w-5 h-5" />
        </span>
      )}
    </nav>
  );
}
