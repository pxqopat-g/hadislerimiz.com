import React, { useEffect, useState } from 'react';
import { getUserStats, type UserReadingStats } from '../../services/userService';

function ProgressRing({ percent, size = 120 }: { percent: number; size?: number }) {
  const stroke = 10;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(percent, 100) / 100) * circumference;

  return (
    <svg width={size} height={size} className="rotate-[-90deg]">
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="currentColor"
        className="theme-progress-ring-bg"
        strokeWidth={stroke}
      />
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

export function ReadingStatsPanel() {
  const [stats, setStats] = useState<UserReadingStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getUserStats()
      .then(setStats)
      .catch(() => setStats(null))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="text-gray-500 text-sm">İstatistikler yükleniyor...</p>;
  if (!stats) return <p className="text-gray-500 text-sm">İstatistikler yüklenemedi.</p>;

  const overallPercent =
    stats.total_hadiths > 0 ? Math.round((stats.unique_read / stats.total_hadiths) * 100) : 0;

  const topCategories = [...stats.by_category]
    .sort((a, b) => b.read / b.total - a.read / a.total)
    .slice(0, 8);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-center gap-6">
        <div className="relative flex-shrink-0">
          <ProgressRing percent={overallPercent} />
          <div className="absolute inset-0 flex flex-col items-center justify-center rotate-0">
            <span className="text-2xl font-bold text-amber-700">{overallPercent}%</span>
            <span className="text-xs text-gray-500">okundu</span>
          </div>
        </div>
        <div className="text-sm text-gray-600 space-y-1 text-center sm:text-left">
          <p><strong>{stats.unique_read}</strong> / {stats.total_hadiths} hadis okundu</p>
          <p>Bugün: <strong>{stats.read_today}</strong> hadis</p>
          <p>Favori: <strong>{stats.favorites_count}</strong></p>
        </div>
      </div>

      {topCategories.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-gray-800 mb-3">Kategori bazında</h3>
          <ul className="space-y-2">
            {topCategories.map((cat) => {
              const pct = cat.total > 0 ? Math.round((cat.read / cat.total) * 100) : 0;
              return (
                <li key={cat.category_id}>
                  <div className="flex justify-between text-xs text-gray-600 mb-1">
                    <span className="truncate pr-2">{cat.name}</span>
                    <span>{cat.read}/{cat.total} ({pct}%)</span>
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
      )}
    </div>
  );
}
