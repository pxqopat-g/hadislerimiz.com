import React from 'react';
import type { PlaceItem } from '../../types/prayerTimes';

interface CitySelectorProps {
  cities: PlaceItem[];
  selectedId: number | null;
  onChange: (city: PlaceItem) => void;
  disabled?: boolean;
}

export function CitySelector({ cities, selectedId, onChange, disabled }: CitySelectorProps) {
  return (
    <select
      id="prayer-city"
      name="address-level2"
      value={selectedId ?? ''}
      disabled={disabled || cities.length === 0}
      autoComplete="address-level2"
      onChange={(e) => {
        const city = cities.find((c) => c.id === Number(e.target.value));
        if (city) onChange(city);
      }}
      className="theme-select w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500 disabled:opacity-50"
    >
      <option value="">İlçe / Şehir seçin</option>
      {cities.map((city) => (
        <option key={city.id} value={city.id}>
          {city.name}
        </option>
      ))}
    </select>
  );
}
