import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Sparkles, Loader2, Save } from 'lucide-react';
import {
  getAdminHeroHadiths,
  createHeroHadith,
  updateHeroHadith,
  deleteHeroHadith,
  type HeroHadithItem,
} from '../../services/adminService';
import { getSurahs, getVersesBySurah } from '../../services/quranService';
import type { Surah } from '../../types/api';
import { ApiClientError } from '../../types/api';
import { Link } from 'react-router-dom';

export function HeroHadithManager() {
  const [items, setItems] = useState<HeroHadithItem[]>([]);
  const [surahs, setSurahs] = useState<Surah[]>([]);
  const [loading, setLoading] = useState(true);
  const [contentType, setContentType] = useState<'hadith' | 'verse'>('hadith');
  const [hadithIdInput, setHadithIdInput] = useState('');
  const [selectedSurahId, setSelectedSurahId] = useState(1);
  const [verseNumberInput, setVerseNumberInput] = useState('1');
  const [displayTextInput, setDisplayTextInput] = useState('');
  const [adding, setAdding] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [editingText, setEditingText] = useState<Record<number, string>>({});

  const selectedSurah = surahs.find((s) => s.id === selectedSurahId);
  const maxVerseNumber = selectedSurah?.verse_count ?? 286;

  const load = async () => {
    setLoading(true);
    try {
      const data = await getAdminHeroHadiths();
      setItems(data);
      setEditingText(
        Object.fromEntries(data.map((item) => [item.id, item.display_text ?? '']))
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    getSurahs()
      .then(setSurahs)
      .catch(() => setSurahs([]));
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdding(true);
    setMessage(null);
    try {
      if (contentType === 'verse') {
        const verseNumber = parseInt(verseNumberInput, 10);
        if (!selectedSurahId || !verseNumber || verseNumber <= 0) {
          setMessage('Geçerli bir sure ve ayet numarası seçin.');
          return;
        }
        if (verseNumber > maxVerseNumber) {
          setMessage(`${selectedSurah?.name ?? 'Bu sure'} için en fazla ${maxVerseNumber} ayet var.`);
          return;
        }

        const verses = await getVersesBySurah(selectedSurahId);
        const verse = verses.find((v) => v.number === verseNumber);
        if (!verse) {
          setMessage('Ayet bulunamadı. Kur\'an verisi yüklü mü kontrol edin (Admin → Kur\'an import).');
          return;
        }

        await createHeroHadith({
          content_type: 'verse',
          verse_id: verse.id,
          surah_id: selectedSurahId,
          verse_number: verseNumber,
          display_text: displayTextInput.trim() || undefined,
        });
      } else {
        const hadithId = parseInt(hadithIdInput, 10);
        if (!hadithId || hadithId <= 0) {
          setMessage('Geçerli bir hadis ID girin.');
          return;
        }
        await createHeroHadith({
          content_type: 'hadith',
          hadith_id: hadithId,
          display_text: displayTextInput.trim() || undefined,
        });
      }
      setHadithIdInput('');
      setDisplayTextInput('');
      setMessage('Hero kaydı eklendi.');
      await load();
    } catch (err) {
      const apiMsg = err instanceof ApiClientError ? err.message : null;
      setMessage(
        apiMsg ??
          (contentType === 'verse'
            ? 'Eklenemedi. Sure/ayet doğru mu ve listede yok mu kontrol edin.'
            : 'Eklenemedi. Hadis ID geçerli mi ve listede yok mu kontrol edin.')
      );
    } finally {
      setAdding(false);
    }
  };

  const saveDisplayText = async (item: HeroHadithItem) => {
    const text = editingText[item.id]?.trim() ?? '';
    await updateHeroHadith(item.id, { display_text: text || null });
    setMessage('Gösterim metni kaydedildi.');
    await load();
  };

  const toggleActive = async (item: HeroHadithItem) => {
    await updateHeroHadith(item.id, { is_active: !item.is_active });
    await load();
  };

  const handleDelete = async (item: HeroHadithItem) => {
    const label =
      item.content_type === 'verse'
        ? `${item.surah_name ?? 'Ayet'} ${item.verse_number ?? ''}`
        : `Hadis #${item.hadith_id}`;
    if (!confirm(`${label} hero listesinden kaldırılsın mı?`)) return;
    await deleteHeroHadith(item.id);
    await load();
  };

  if (loading) {
    return <p className="text-gray-500">Yükleniyor...</p>;
  }

  return (
    <div className="bg-white rounded-xl shadow-lg p-6">
      <div className="flex items-center gap-2 mb-4">
        <Sparkles className="w-5 h-5 text-amber-600" />
        <h2 className="text-xl font-islamic font-semibold text-gray-900">Anasayfa Hero İçerikleri</h2>
      </div>
      <p className="text-sm text-gray-600 mb-6">
        Hero bölümünde gösterilecek özel cümle/metni siz yazarsınız. Ravi ve kaynak tıklanabilir kalır.
      </p>

      <form onSubmit={handleAdd} className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 mb-6 items-end">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Tip</label>
          <select
            value={contentType}
            onChange={(e) => setContentType(e.target.value as 'hadith' | 'verse')}
            className="w-full rounded-md border-gray-300 shadow-sm focus:border-amber-500 focus:ring-amber-500"
          >
            <option value="hadith">Hadis</option>
            <option value="verse">Ayet</option>
          </select>
        </div>

        {contentType === 'verse' ? (
          <>
            <div>
              <label htmlFor="hero-surah" className="block text-sm font-medium text-gray-700 mb-1">
                Sure
              </label>
              <select
                id="hero-surah"
                value={selectedSurahId}
                onChange={(e) => {
                  const surahId = Number(e.target.value);
                  setSelectedSurahId(surahId);
                  const surah = surahs.find((s) => s.id === surahId);
                  const current = parseInt(verseNumberInput, 10);
                  if (surah && current > surah.verse_count) {
                    setVerseNumberInput('1');
                  }
                }}
                className="w-full rounded-md border-gray-300 shadow-sm focus:border-amber-500 focus:ring-amber-500"
              >
                {surahs.map((surah) => (
                  <option key={surah.id} value={surah.id}>
                    {surah.id}. {surah.name} ({surah.verse_count})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="hero-verse-number" className="block text-sm font-medium text-gray-700 mb-1">
                Ayet
              </label>
              <input
                id="hero-verse-number"
                type="number"
                min={1}
                max={maxVerseNumber}
                value={verseNumberInput}
                onChange={(e) => setVerseNumberInput(e.target.value)}
                className="w-full rounded-md border-gray-300 shadow-sm focus:border-amber-500 focus:ring-amber-500"
              />
            </div>
          </>
        ) : (
          <div className="sm:col-span-2">
            <label htmlFor="hero-hadith-id" className="block text-sm font-medium text-gray-700 mb-1">
              Hadis ID
            </label>
            <input
              id="hero-hadith-id"
              type="number"
              min={1}
              value={hadithIdInput}
              onChange={(e) => setHadithIdInput(e.target.value)}
              className="w-full rounded-md border-gray-300 shadow-sm focus:border-amber-500 focus:ring-amber-500"
            />
          </div>
        )}

        <div className="sm:col-span-2 lg:col-span-1">
          <label htmlFor="hero-display-text" className="block text-sm font-medium text-gray-700 mb-1">
            {contentType === 'verse' ? 'Türkçe meal (isteğe bağlı)' : 'Gösterim metni'}
          </label>
          <input
            id="hero-display-text"
            type="text"
            value={displayTextInput}
            onChange={(e) => setDisplayTextInput(e.target.value)}
            placeholder={
              contentType === 'verse'
                ? 'Boş bırakılırsa varsayılan meal kullanılır'
                : "Hero'da görünecek cümle"
            }
            className="w-full rounded-md border-gray-300 shadow-sm focus:border-amber-500 focus:ring-amber-500"
          />
        </div>
        <button
          type="submit"
          disabled={adding}
          className="inline-flex items-center justify-center gap-2 bg-amber-600 text-white px-4 py-2 rounded-md hover:bg-amber-700 disabled:opacity-50"
        >
          {adding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
          Ekle
        </button>
      </form>

      {message && (
        <p className="text-sm text-amber-800 bg-amber-50 border border-amber-100 rounded-md px-3 py-2 mb-4">
          {message}
        </p>
      )}

      {items.length === 0 ? (
        <p className="text-sm text-gray-500">Henüz hero içeriği yok.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Tip</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Ref</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase min-w-[240px]">
                  Gösterim metni
                </th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Durum</th>
                <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">İşlem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {items.map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-3 capitalize">{item.content_type}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {item.content_type === 'verse' ? (
                      <span className="text-amber-700 font-medium">
                        {item.surah_name} {item.verse_number}.
                      </span>
                    ) : item.hadith_id ? (
                      <Link
                        to={`/hadisler/${item.hadith_id}`}
                        className="text-amber-700 hover:underline font-medium"
                        target="_blank"
                        rel="noreferrer"
                      >
                        {item.hadith_id}
                      </Link>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={editingText[item.id] ?? ''}
                        onChange={(e) =>
                          setEditingText((prev) => ({ ...prev, [item.id]: e.target.value }))
                        }
                        className="flex-1 min-w-0 rounded-md border-gray-300 text-sm focus:border-amber-500 focus:ring-amber-500"
                      />
                      <button
                        type="button"
                        onClick={() => saveDisplayText(item)}
                        className="text-amber-700 hover:text-amber-900 p-1"
                        title="Kaydet"
                      >
                        <Save className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleActive(item)}
                      className={`text-xs px-2 py-1 rounded-full ${
                        item.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {item.is_active ? 'Aktif' : 'Pasif'}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
                      className="text-red-600 hover:text-red-800"
                    >
                      <Trash2 className="w-4 h-4 inline" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
