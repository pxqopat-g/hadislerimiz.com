import React, { useEffect, useState } from 'react';
import { Plus, Save, Trash2, Pencil, X } from 'lucide-react';
import { YearSelector } from '../Calendar/YearSelector';
import { getAvailableYears } from '../../services/religiousDateService';
import {
  getAdminReligiousDates,
  updateReligiousDate,
  createReligiousDate,
  deleteReligiousDate,
} from '../../services/adminService';
import { getTypeStyle, isValidGregorianDate } from '../../utils/calendarUtils';
import type { ReligiousDate } from '../../types/api';

const EVENT_TYPES = [
  'kandil',
  'bayram',
  'arefe',
  'ramazan',
  'three_months',
  'new_year',
  'ashura',
] as const;

type EventType = (typeof EVENT_TYPES)[number];

interface DateFormData {
  name: string;
  year: number;
  type: EventType;
  start_date: string;
  end_date: string;
  hijri_start: string;
  hijri_end: string;
  celebration_message: string;
}

const emptyForm = (year: number): DateFormData => ({
  name: '',
  year,
  type: 'kandil',
  start_date: '',
  end_date: '',
  hijri_start: '',
  hijri_end: '',
  celebration_message: '',
});

export function ReligiousDateManager() {
  const [years, setYears] = useState<number[]>([]);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [dates, setDates] = useState<ReligiousDate[]>([]);
  const [drafts, setDrafts] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<DateFormData>(emptyForm(new Date().getFullYear()));
  const [formSaving, setFormSaving] = useState(false);

  const loadDates = () => {
    setLoading(true);
    setMessage(null);
    getAdminReligiousDates(selectedYear)
      .then((rows) => {
        setDates(rows);
        const initial: Record<number, string> = {};
        rows.forEach((row) => {
          initial[row.id] = row.celebration_message ?? '';
        });
        setDrafts(initial);
      })
      .catch(() => setMessage('Kayıtlar yüklenemedi.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    getAvailableYears()
      .then(setYears)
      .catch(console.error);
  }, []);

  useEffect(() => {
    loadDates();
  }, [selectedYear]);

  const handleSaveMessage = async (id: number) => {
    setSavingId(id);
    setMessage(null);
    try {
      await updateReligiousDate(id, { celebration_message: drafts[id]?.trim() || null });
      setDates((prev) =>
        prev.map((row) =>
          row.id === id ? { ...row, celebration_message: drafts[id]?.trim() || null } : row
        )
      );
      setMessage('Kutlama mesajı kaydedildi.');
    } catch {
      setMessage('Kayıt başarısız.');
    } finally {
      setSavingId(null);
    }
  };

  const openCreateForm = () => {
    setEditingId(null);
    setForm(emptyForm(selectedYear));
    setShowForm(true);
  };

  const openEditForm = (row: ReligiousDate) => {
    const start = isValidGregorianDate(row.start_date) ? row.start_date! : row.gregorian_date;
    const end = isValidGregorianDate(row.end_date) ? row.end_date! : start;
    const hijriStart = row.hijri_start ?? row.hijri_date;
    const hijriEnd = row.hijri_end ?? hijriStart;
    setEditingId(row.id);
    setForm({
      name: row.name,
      year: row.year,
      type: row.type as EventType,
      start_date: start,
      end_date: end,
      hijri_start: hijriStart,
      hijri_end: hijriEnd,
      celebration_message: row.celebration_message ?? '',
    });
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormSaving(true);
    setMessage(null);
    try {
      const payload = {
        name: form.name.trim(),
        year: form.year,
        type: form.type,
        start_date: form.start_date,
        end_date: form.end_date || form.start_date,
        hijri_start: form.hijri_start,
        hijri_end: form.hijri_end || form.hijri_start,
        celebration_message: form.celebration_message.trim() || null,
      };

      if (editingId) {
        await updateReligiousDate(editingId, payload);
        setMessage('Kayıt güncellendi.');
      } else {
        await createReligiousDate(payload);
        setMessage('Yeni kayıt eklendi.');
      }
      closeForm();
      loadDates();
    } catch {
      setMessage('İşlem başarısız.');
    } finally {
      setFormSaving(false);
    }
  };

  const handleDelete = async (id: number, name: string) => {
    if (!window.confirm(`"${name}" kaydını silmek istediğinize emin misiniz?`)) return;
    setMessage(null);
    try {
      await deleteReligiousDate(id);
      setMessage('Kayıt silindi.');
      loadDates();
    } catch {
      setMessage('Silme başarısız.');
    }
  };

  if (loading) return <p className="text-gray-500">Yükleniyor...</p>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <YearSelector years={years} selectedYear={selectedYear} onYearChange={setSelectedYear} />
        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium bg-amber-600 text-white hover:bg-amber-500"
        >
          <Plus className="w-4 h-4" />
          Yeni Kayıt
        </button>
        {message && <p className="text-sm text-amber-700">{message}</p>}
      </div>

      {showForm && (
        <form
          onSubmit={handleFormSubmit}
          className="bg-white border border-amber-200 rounded-xl p-6 shadow-sm space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900">
              {editingId ? 'Kaydı Düzenle' : 'Yeni Dini Gün'}
            </h3>
            <button type="button" onClick={closeForm} className="p-1 text-gray-500 hover:text-gray-700" aria-label="Kapat">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-sm text-gray-600">İsim</span>
              <input
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
              />
            </label>
            <label className="block">
              <span className="text-sm text-gray-600">Tip</span>
              <select
                value={form.type}
                onChange={(e) => setForm((f) => ({ ...f, type: e.target.value as EventType }))}
                className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
              >
                {EVENT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-sm text-gray-600">Yıl</span>
              <input
                required
                type="number"
                value={form.year}
                onChange={(e) => setForm((f) => ({ ...f, year: Number(e.target.value) }))}
                className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
              />
            </label>
            <label className="block">
              <span className="text-sm text-gray-600">Başlangıç (Miladi)</span>
              <input
                required
                type="date"
                value={form.start_date}
                onChange={(e) => setForm((f) => ({ ...f, start_date: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
              />
            </label>
            <label className="block">
              <span className="text-sm text-gray-600">Bitiş (Miladi)</span>
              <input
                type="date"
                value={form.end_date}
                onChange={(e) => setForm((f) => ({ ...f, end_date: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
              />
            </label>
            <label className="block">
              <span className="text-sm text-gray-600">Hicri Başlangıç</span>
              <input
                required
                value={form.hijri_start}
                onChange={(e) => setForm((f) => ({ ...f, hijri_start: e.target.value }))}
                placeholder="ör. 1 Ramazan 1447"
                className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
              />
            </label>
            <label className="block">
              <span className="text-sm text-gray-600">Hicri Bitiş</span>
              <input
                value={form.hijri_end}
                onChange={(e) => setForm((f) => ({ ...f, hijri_end: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
              />
            </label>
          </div>

          <label className="block">
            <span className="text-sm text-gray-600">Kutlama Mesajı</span>
            <textarea
              value={form.celebration_message}
              onChange={(e) => setForm((f) => ({ ...f, celebration_message: e.target.value }))}
              rows={2}
              className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm resize-y"
            />
          </label>

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={formSaving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium bg-amber-600 text-white hover:bg-amber-500 disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {formSaving ? 'Kaydediliyor…' : editingId ? 'Güncelle' : 'Ekle'}
            </button>
            <button
              type="button"
              onClick={closeForm}
              className="px-4 py-2 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-100"
            >
              İptal
            </button>
          </div>
        </form>
      )}

      <div className="bg-white border border-amber-100 rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left px-4 py-3 text-gray-600 font-medium">Tarih</th>
                <th className="text-left px-4 py-3 text-gray-600 font-medium">Hicri</th>
                <th className="text-left px-4 py-3 text-gray-600 font-medium">İsim</th>
                <th className="text-left px-4 py-3 text-gray-600 font-medium">Tip</th>
                <th className="text-left px-4 py-3 text-gray-600 font-medium min-w-[240px]">Kutlama Mesajı</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {dates.map((row) => {
                const start = isValidGregorianDate(row.start_date) ? row.start_date! : row.gregorian_date;
                const end = isValidGregorianDate(row.end_date) ? row.end_date! : start;
                const dateLabel = start === end ? start : `${start} – ${end}`;
                const hijri = row.hijri_start ?? row.hijri_date;
                const dirty = (drafts[row.id] ?? '') !== (row.celebration_message ?? '');

                return (
                  <tr key={row.id} className="border-t border-gray-100 align-top">
                    <td className="px-4 py-3 text-gray-700 whitespace-nowrap">{dateLabel}</td>
                    <td className="px-4 py-3 text-gray-500 whitespace-nowrap">{hijri}</td>
                    <td className="px-4 py-3 text-gray-900 font-medium">{row.name}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full ${getTypeStyle(row.type as ReligiousDate['type'])}`}>
                        {row.type}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <textarea
                        value={drafts[row.id] ?? ''}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [row.id]: e.target.value,
                          }))
                        }
                        rows={2}
                        placeholder="Kutlama mesajı girin…"
                        className="w-full min-w-[200px] rounded-lg border border-gray-200 bg-white text-gray-900 px-3 py-2 text-sm resize-y focus:ring-amber-500 focus:border-amber-500"
                      />
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleSaveMessage(row.id)}
                          disabled={!dirty || savingId === row.id}
                          className="p-1.5 rounded-lg text-amber-700 hover:bg-amber-50 disabled:opacity-40"
                          title="Mesajı kaydet"
                          aria-label="Mesajı kaydet"
                        >
                          <Save className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditForm(row)}
                          className="p-1.5 rounded-lg text-gray-600 hover:bg-gray-100"
                          title="Düzenle"
                          aria-label="Düzenle"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(row.id, row.name)}
                          className="p-1.5 rounded-lg text-red-600 hover:bg-red-50"
                          title="Sil"
                          aria-label="Sil"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {dates.length === 0 && (
          <p className="px-4 py-8 text-center text-gray-500">Bu yıl için kayıt bulunamadı.</p>
        )}
      </div>
    </div>
  );
}
