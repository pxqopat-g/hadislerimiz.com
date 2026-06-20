import React from 'react';
import { Clock, Sunrise, Sun, SunMedium, Sunset, Moon, type LucideIcon } from 'lucide-react';
import type { PrayerTimes as PrayerTimeItem } from '../types/prayerTimes';

const PRAYER_ICONS: Record<string, LucideIcon> = {
  İmsak: Sunrise,
  Güneş: Sunrise,
  Öğle: Sun,
  İkindi: SunMedium,
  Akşam: Sunset,
  Yatsı: Moon,
};

function PrayerIcon({ name }: { name: string }) {
  const Icon = PRAYER_ICONS[name] ?? Clock;
  return <Icon className="text-amber-600 w-6 h-6 lg:w-7 lg:h-7" aria-hidden="true" />;
}

export function PrayerTimesGrid({ times }: { times: PrayerTimeItem[] }) {
  return (
    <>
      {/* Mobile / tablet: vertical list */}
      <div className="mt-8 grid gap-4 lg:hidden">
        {times.map((prayer) => (
          <div
            key={prayer.name}
            className="flex items-center justify-between p-4 rounded-lg theme-card-soft"
          >
            <div className="flex items-center gap-4">
              <PrayerIcon name={prayer.name} />
              <span className="font-islamic text-lg text-gray-900">{prayer.name}</span>
            </div>
            <span className="font-islamic text-xl text-amber-700 font-semibold">{prayer.time}</span>
          </div>
        ))}
      </div>

      {/* Large screens: 6 columns */}
      <div className="mt-8 hidden lg:grid grid-cols-6 gap-4">
        {times.map((prayer) => (
          <div
            key={prayer.name}
            className="flex flex-col items-center justify-center text-center p-5 rounded-xl theme-card-soft shadow-sm"
          >
            <PrayerIcon name={prayer.name} />
            <span className="font-islamic text-sm text-gray-700 mt-3 mb-2">{prayer.name}</span>
            <span className="font-islamic text-xl text-amber-700 font-semibold">{prayer.time}</span>
          </div>
        ))}
      </div>
    </>
  );
}
