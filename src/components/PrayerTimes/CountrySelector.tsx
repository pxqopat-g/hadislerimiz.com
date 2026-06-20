import React from 'react';
import type { PlaceItem } from '../../types/prayerTimes';

interface CountrySelectorProps {
  countries: PlaceItem[];
  selectedId: number | null;
  onChange: (country: PlaceItem) => void;
  disabled?: boolean;
}

export function CountrySelector({ countries, selectedId, onChange, disabled }: CountrySelectorProps) {
  return (
    <select
      id="prayer-country"
      name="country"
      value={selectedId ?? ''}
      disabled={disabled || countries.length === 0}
      autoComplete="country"
      onChange={(e) => {
        const country = countries.find((c) => c.id === Number(e.target.value));
        if (country) onChange(country);
      }}
      className="theme-select w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500 disabled:opacity-50"
    >
      <option value="">Ülke seçin</option>
      {countries.map((country) => (
        <option key={country.id} value={country.id}>
          {country.name}
        </option>
      ))}
    </select>
  );
}
