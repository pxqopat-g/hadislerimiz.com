import React from 'react';

interface QuranSurahStatsProps {
  readCount: number;
  memorizedCount: number;
}

export function QuranSurahStats({ readCount, memorizedCount }: QuranSurahStatsProps) {
  return (
    <div className="grid grid-cols-2 gap-4">
      <div className="theme-stat-emerald rounded-xl p-4 text-center shadow-sm">
        <p className="text-3xl font-bold text-emerald-700">{readCount}</p>
        <p className="text-sm text-emerald-900/60 mt-1">Okunan ayet (bu sure)</p>
      </div>
      <div className="theme-stat-amber rounded-xl p-4 text-center shadow-sm">
        <p className="text-3xl font-bold text-amber-700">{memorizedCount}</p>
        <p className="text-sm text-amber-900/60 mt-1">Ezberlenen ayet (bu sure)</p>
      </div>
    </div>
  );
}
