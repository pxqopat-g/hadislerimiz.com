import React from 'react';
import type { PlaceItem } from '../../types/prayerTimes';

interface StateSelectorProps {
  states: PlaceItem[];
  selectedId: number | null;
  onChange: (state: PlaceItem) => void;
  disabled?: boolean;
}

export function StateSelector({ states, selectedId, onChange, disabled }: StateSelectorProps) {
  return (
    <select
      id="prayer-state"
      name="address-level1"
      value={selectedId ?? ''}
      disabled={disabled || states.length === 0}
      autoComplete="address-level1"
      onChange={(e) => {
        const state = states.find((s) => s.id === Number(e.target.value));
        if (state) onChange(state);
      }}
      className="theme-select w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500 disabled:opacity-50"
    >
      <option value="">İl / Eyalet seçin</option>
      {states.map((state) => (
        <option key={state.id} value={state.id}>
          {state.name}
        </option>
      ))}
    </select>
  );
}
