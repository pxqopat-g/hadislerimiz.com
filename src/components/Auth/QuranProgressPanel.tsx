import React, { useEffect, useState } from 'react';
import { getQuranUserStats, startKhatm, cancelKhatm } from '../../services/quranUserService';
import type { QuranUserStats } from '../../types/quran';

type SurahProgressItem = {
  id: number;
  name: string;
  verse_count: number;
  count: number;
};

function sortSurahsByProgress(surahs: SurahProgressItem[]): SurahProgressItem[] {
  return [...surahs]
    .filter((s) => s.count > 0)
    .sort((a, b) => {
      const aPct = a.verse_count > 0 ? a.count / a.verse_count : 0;
      const bPct = b.verse_count > 0 ? b.count / b.verse_count : 0;
      if (bPct !== aPct) return bPct - aPct;
      return a.id - b.id;
    });
}

function SurahProgressList({ title, surahs }: { title: string; surahs: SurahProgressItem[] }) {
  if (surahs.length === 0) return null;

  return (
    <div>
      <h3 className="text-sm font-semibold text-gray-800 mb-3">{title}</h3>
      <ul className="space-y-2 max-h-80 overflow-y-auto pr-1">
        {surahs.map((s) => {
          const pct = s.verse_count > 0 ? Math.round((s.count / s.verse_count) * 100) : 0;
          return (
            <li key={s.id}>
              <div className="flex justify-between text-xs text-gray-600 mb-1">
                <span className="truncate pr-2">
                  {s.id}. {s.name}
                </span>
                <span className="shrink-0">
                  {s.count}/{s.verse_count} ({pct}%)
                </span>
              </div>
              <div className="h-1.5 theme-progress-track">
                <div
                  className="h-full rounded-full transition-all bg-gradient-to-r from-amber-600 via-amber-500 to-amber-300"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function ProgressRing({ percent, size = 100 }: { percent: number; size?: number }) {
  const stroke = 8;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(percent, 100) / 100) * circumference;

  return (
    <svg width={size} height={size} className="rotate-[-90deg]">
      <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="currentColor" className="theme-progress-ring-bg" strokeWidth={stroke} />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="#d97706"
        strokeWidth={stroke}
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        strokeLinecap="round"
      />
    </svg>
  );
}

export function QuranProgressPanel() {
  const [stats, setStats] = useState<QuranUserStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [startingKhatm, setStartingKhatm] = useState(false);
  const [cancellingKhatm, setCancellingKhatm] = useState(false);

  const load = () => {
    getQuranUserStats()
      .then(setStats)
      .catch(() => setStats(null))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleStartKhatm = async () => {
    if (!confirm('Yeni bir hatim başlatmak istiyor musunuz?')) return;
    setStartingKhatm(true);
    try {
      await startKhatm();
      load();
    } finally {
      setStartingKhatm(false);
    }
  };

  const handleCancelKhatm = async () => {
    if (!confirm('Aktif hatimi iptal etmek istiyor musunuz?')) return;
    setCancellingKhatm(true);
    try {
      await cancelKhatm();
      load();
    } finally {
      setCancellingKhatm(false);
    }
  };

  if (loading) return <p className="text-gray-500 text-sm">Kur'an istatistikleri yükleniyor...</p>;
  if (!stats) return <p className="text-gray-500 text-sm">Kur'an istatistikleri yüklenemedi.</p>;

  const khatmPercent = stats.active_khatm
    ? Math.round((stats.active_khatm.verses_read_count / stats.total_verses) * 100)
    : 0;

  const surahItems = stats.by_surah.map((s) => ({
    id: s.id,
    name: s.name,
    verse_count: Number(s.verse_count),
    read_count: Number(s.read_count),
    memorized_count: Number(s.memorized_count),
  }));

  const readSurahs = sortSurahsByProgress(
    surahItems.map((s) => ({
      id: s.id,
      name: s.name,
      verse_count: s.verse_count,
      count: s.read_count,
    }))
  );

  const memorizedSurahs = sortSurahsByProgress(
    surahItems.map((s) => ({
      id: s.id,
      name: s.name,
      verse_count: s.verse_count,
      count: s.memorized_count,
    }))
  );

  return (
    <div className="space-y-6 text-sm text-gray-600">
      <div className="flex flex-col sm:flex-row items-center gap-6">
        <div className="relative flex-shrink-0">
          <ProgressRing percent={stats.read_percent} />
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-xl font-bold text-amber-700">{stats.read_percent}%</span>
            <span className="text-xs text-gray-500">okundu</span>
          </div>
        </div>
        <div className="space-y-1 text-center sm:text-left">
          <p>
            <strong>{stats.read_count}</strong> / {stats.total_verses} ayet okundu
          </p>
          <p>
            Ezber: <strong>{stats.memorized_count}</strong> ayet ({stats.memorized_percent}%)
          </p>
          <p>
            Favori ayet: <strong>{stats.favorites_count}</strong>
          </p>
          <p>
            Tamamlanan hatim: <strong>{stats.completed_khatm_count}</strong>
          </p>
        </div>
      </div>

      {stats.active_khatm ? (
        <div className="bg-amber-50 rounded-lg p-4">
          <p className="font-medium text-amber-900 mb-2">Aktif hatim</p>
          <div className="h-2 theme-progress-track mb-1">
            <div
              className="h-full bg-gradient-to-r from-amber-600 to-amber-400 rounded-full"
              style={{ width: `${khatmPercent}%` }}
            />
          </div>
          <p className="text-xs text-amber-800 mb-3">
            {stats.active_khatm.verses_read_count} / {stats.total_verses} ayet ({khatmPercent}%)
          </p>
          <button
            type="button"
            onClick={handleCancelKhatm}
            disabled={cancellingKhatm}
            className="text-sm px-4 py-2 rounded-lg border border-red-200 text-red-700 bg-white hover:bg-red-50 disabled:opacity-50"
          >
            {cancellingKhatm ? 'İptal ediliyor...' : 'Hatimi İptal Et'}
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={handleStartKhatm}
          disabled={startingKhatm}
          className="text-sm px-4 py-2 rounded-lg bg-amber-600 text-white hover:bg-amber-700 disabled:opacity-50"
        >
          {startingKhatm ? 'Başlatılıyor...' : 'Yeni hatim başlat'}
        </button>
      )}

      <SurahProgressList title="Sure bazında okuma" surahs={readSurahs} />
      <SurahProgressList title="Sure bazında ezber" surahs={memorizedSurahs} />
    </div>
  );
}
