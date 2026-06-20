import React, { useEffect, useState } from 'react';
import { Search, Save, Loader2, User, Trash2 } from 'lucide-react';
import { getAdminTags, updateTag, deleteTag } from '../../services/adminService';
import type { HadithTag } from '../../types/tag';

export function NarratorManager() {
  const [narrators, setNarrators] = useState<HadithTag[]>([]);
  const [selected, setSelected] = useState<HadithTag | null>(null);
  const [search, setSearch] = useState('');
  const [description, setDescription] = useState('');
  const [era, setEra] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    loadNarrators(search);
  }, [search]);

  const loadNarrators = async (term: string) => {
    setLoading(true);
    try {
      const tags = (await getAdminTags('narrator')) as HadithTag[];
      if (!term.trim()) {
        setNarrators(tags);
        return;
      }
      const q = term.trim().toLocaleLowerCase('tr');
      setNarrators(tags.filter((t) => t.name.toLocaleLowerCase('tr').includes(q)));
    } catch (err) {
      console.error('Error loading narrators:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSelect = (n: HadithTag) => {
    setSelected(n);
    setDescription(n.description || '');
    setEra(n.era || '');
    setMessage(null);
  };

  const handleSave = async () => {
    if (!selected) return;
    setSaving(true);
    setMessage(null);

    try {
      await updateTag(selected.id, {
        description: description.trim() || null,
        era: era.trim() || null,
      });
      setMessage({ type: 'ok', text: 'Kaydedildi.' });
      setNarrators((prev) =>
        prev.map((x) =>
          x.id === selected.id
            ? { ...x, description: description.trim() || null, era: era.trim() || null }
            : x
        )
      );
      setSelected((prev) =>
        prev ? { ...prev, description: description.trim() || null, era: era.trim() || null } : prev
      );
    } catch {
      setMessage({ type: 'err', text: 'Kaydedilirken bir hata oluştu.' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selected) return;
    const count = selected.hadith_count ?? 0;
    const msg =
      count > 0
        ? `"${selected.name}" silinsin mi? Bu nakledene bağlı ${count} hadis etiketi kalabilir.`
        : `"${selected.name}" silinsin mi?`;
    if (!confirm(msg)) return;

    setDeleting(true);
    setMessage(null);
    try {
      await deleteTag(selected.id);
      setNarrators((prev) => prev.filter((x) => x.id !== selected.id));
      setSelected(null);
      setMessage({ type: 'ok', text: 'Nakleden silindi.' });
    } catch {
      setMessage({ type: 'err', text: 'Silinirken bir hata oluştu.' });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-lg p-6">
      <div className="flex items-center gap-2 mb-6">
        <User className="w-5 h-5 text-amber-600" />
        <h2 className="text-xl font-islamic font-semibold text-gray-900">Nakleden Profilleri</h2>
      </div>

      <div className="grid md:grid-cols-[320px_1fr] gap-6">
        <div>
          <div className="relative mb-3">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Nakleden ara..."
              className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
            />
          </div>
          <div className="border border-gray-200 rounded-md max-h-[32rem] overflow-y-auto">
            {loading ? (
              <div className="p-4 text-sm text-gray-500 text-center">Yükleniyor...</div>
            ) : narrators.length === 0 ? (
              <div className="p-4 text-sm text-gray-500 text-center">Sonuç yok.</div>
            ) : (
              narrators.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => handleSelect(n)}
                  className={`w-full text-left px-3 py-2 text-sm border-b border-gray-100 last:border-b-0 transition-colors ${
                    selected?.id === n.id
                      ? 'bg-amber-50 text-amber-800'
                      : 'hover:bg-gray-50 text-gray-700'
                  }`}
                >
                  <div className="font-medium truncate">{n.name}</div>
                  <div className="text-xs text-gray-500">
                    {n.hadith_count} hadis
                    {n.era ? ` · ${n.era}` : ''}
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        <div>
          {selected ? (
            <div className="space-y-4">
              <div>
                <div className="text-xs uppercase tracking-wide text-gray-500 mb-1">Düzenlenen</div>
                <div className="text-lg font-islamic font-semibold text-gray-900">{selected.name}</div>
                <div className="text-xs text-gray-500">{selected.hadith_count} hadis</div>
              </div>

              <div>
                <label htmlFor="era" className="block text-sm font-medium text-gray-700">
                  Dönem
                </label>
                <input
                  id="era"
                  type="text"
                  value={era}
                  onChange={(e) => setEra(e.target.value)}
                  placeholder="Örn: Sahabi · Medine dönemi"
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-amber-500 focus:ring-amber-500"
                />
              </div>

              <div>
                <label htmlFor="description" className="block text-sm font-medium text-gray-700">
                  Biyografi
                </label>
                <textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={8}
                  placeholder="Kısa biyografi, hayatı ve hadis rivayetindeki yeri..."
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-amber-500 focus:ring-amber-500"
                />
              </div>

              {message && (
                <div
                  className={`text-sm px-3 py-2 rounded-md ${
                    message.type === 'ok'
                      ? 'bg-green-50 text-green-700'
                      : 'bg-red-50 text-red-700'
                  }`}
                >
                  {message.text}
                </div>
              )}

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="inline-flex items-center gap-2 bg-amber-600 text-white px-4 py-2 rounded-md hover:bg-amber-700 disabled:opacity-50"
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  Kaydet
                </button>
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={deleting}
                  className="inline-flex items-center gap-2 bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700 disabled:opacity-50"
                >
                  {deleting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Trash2 className="w-4 h-4" />
                  )}
                  Sil
                </button>
              </div>
            </div>
          ) : (
            <div className="h-full flex items-center justify-center text-gray-500 text-sm border-2 border-dashed border-gray-200 rounded-lg p-8">
              Düzenlemek için bir nakleden seçin.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
