import React from 'react';
import type { ReligiousDate } from '../../types/api';
import { getTypeStyle, formatGregorianDate, resolveGregorianDate, resolveGregorianEndDate } from '../../utils/calendarUtils';

interface CalendarTableViewProps {
  dates: ReligiousDate[];
}

export function CalendarTableView({ dates }: CalendarTableViewProps) {
  return (
    <div className="bg-white rounded-xl shadow-lg overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Tarih Aralığı
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Dini Günün Adı
              </th>
              <th className="hidden md:table-cell px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Hicri Tarih
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {dates.map((date) => {
              const startStr = resolveGregorianDate(date);
              const endStr = resolveGregorianEndDate(date);
              const rangeLabel =
                startStr === endStr
                  ? formatGregorianDate(startStr)
                  : `${formatGregorianDate(startStr)} – ${formatGregorianDate(endStr)}`;

              const hijriStart = date.hijri_start ?? date.hijri_date;
              const hijriEnd = date.hijri_end ?? hijriStart;
              const hijriLabel = hijriStart === hijriEnd ? hijriStart : `${hijriStart} – ${hijriEnd}`;

              return (
                <tr key={date.id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{rangeLabel}</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getTypeStyle(date.type)}`}>
                      {date.name}
                    </span>
                  </td>
                  <td className="hidden md:table-cell px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {hijriLabel}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
