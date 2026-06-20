import React from 'react';

interface YearSelectorProps {
  years: number[];
  selectedYear: number;
  onYearChange: (year: number) => void;
}

export function YearSelector({ years, selectedYear, onYearChange }: YearSelectorProps) {
  return (
    <select
      id="calendar-year"
      name="year"
      value={selectedYear}
      onChange={(e) => onYearChange(Number(e.target.value))}
      autoComplete="off"
              className="theme-select w-auto min-w-[6.5rem] px-4 py-2 border border-amber-200 bg-white rounded-xl text-sm focus:ring-2 focus:ring-amber-400/50 focus:border-amber-400"
    >
      {years.map((year) => (
        <option key={year} value={year}>
          {year}
        </option>
      ))}
    </select>
  );
}