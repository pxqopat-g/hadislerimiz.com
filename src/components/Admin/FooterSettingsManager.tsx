import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Save } from 'lucide-react';
import { getCategories } from '../../services/categoryService';
import { getCollections } from '../../services/tagService';
import { getFooterSettings, updateFooterSettings } from '../../services/siteService';
import type { Category } from '../../types/api';
import type { HadithTag } from '../../types/tag';

export function FooterSettingsManager() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [collections, setCollections] = useState<HadithTag[]>([]);
  const [categoryIds, setCategoryIds] = useState<number[]>([]);
  const [sourceIds, setSourceIds] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([getCategories(), getCollections(), getFooterSettings()])
      .then(([cats, cols, settings]) => {
        setCategories(cats);
        setCollections(cols);
        setCategoryIds(settings.category_ids);
        setSourceIds(settings.source_ids);
      })
      .finally(() => setLoading(false));
  }, []);

  const move = (ids: number[], setIds: (v: number[]) => void, index: number, dir: -1 | 1) => {
    const next = index + dir;
    if (next < 0 || next >= ids.length) return;
    const copy = [...ids];
    [copy[index], copy[next]] = [copy[next], copy[index]];
    setIds(copy);
  };

  const toggle = (ids: number[], setIds: (v: number[]) => void, id: number) => {
    if (ids.includes(id)) {
      setIds(ids.filter((x) => x !== id));
    } else {
      setIds([...ids, id]);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage(null);
    try {
      await updateFooterSettings({ category_ids: categoryIds, source_ids: sourceIds });
      setMessage('Kaydedildi.');
    } catch {
      setMessage('Kayıt başarısız.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p className="text-gray-500">Yükleniyor...</p>;

  const selectableCategories = categories.filter((c) => c.parent_id !== null);

  return (
    <div className="space-y-8 max-w-3xl">
      <section className="bg-white border border-amber-100 rounded-xl shadow-sm p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Footer — Kategoriler</h2>
        <div className="grid sm:grid-cols-2 gap-2 max-h-64 overflow-y-auto mb-4">
          {selectableCategories.map((c) => (
            <label key={c.id} className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                checked={categoryIds.includes(c.id)}
                onChange={() => toggle(categoryIds, setCategoryIds, c.id)}
                className="theme-checkbox"
              />
              {c.name}
            </label>
          ))}
        </div>
        {categoryIds.length > 0 && (
          <ul className="space-y-1 text-sm">
            {categoryIds.map((id, i) => {
              const cat = categories.find((c) => c.id === id);
              if (!cat) return null;
              return (
                <li key={id} className="flex items-center justify-between bg-gray-50 border border-gray-100 px-3 py-2 rounded-lg">
                  <span className="text-gray-800">{cat.name}</span>
                  <div className="flex gap-1">
                    <button type="button" onClick={() => move(categoryIds, setCategoryIds, i, -1)} className="p-1 text-gray-400 hover:text-gray-700"><ArrowUp className="w-4 h-4" /></button>
                    <button type="button" onClick={() => move(categoryIds, setCategoryIds, i, 1)} className="p-1 text-gray-400 hover:text-gray-700"><ArrowDown className="w-4 h-4" /></button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="bg-white border border-amber-100 rounded-xl shadow-sm p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Footer — Hadis Kaynakları</h2>
        <div className="grid sm:grid-cols-2 gap-2 max-h-64 overflow-y-auto mb-4">
          {collections.map((c) => (
            <label key={c.id} className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                checked={sourceIds.includes(c.id)}
                onChange={() => toggle(sourceIds, setSourceIds, c.id)}
                className="theme-checkbox"
              />
              {c.name}
            </label>
          ))}
        </div>
        {sourceIds.length > 0 && (
          <ul className="space-y-1 text-sm">
            {sourceIds.map((id, i) => {
              const col = collections.find((c) => c.id === id);
              if (!col) return null;
              return (
                <li key={id} className="flex items-center justify-between bg-gray-50 border border-gray-100 px-3 py-2 rounded-lg">
                  <span className="text-gray-800">{col.name}</span>
                  <div className="flex gap-1">
                    <button type="button" onClick={() => move(sourceIds, setSourceIds, i, -1)} className="p-1 text-gray-400 hover:text-gray-700"><ArrowUp className="w-4 h-4" /></button>
                    <button type="button" onClick={() => move(sourceIds, setSourceIds, i, 1)} className="p-1 text-gray-400 hover:text-gray-700"><ArrowDown className="w-4 h-4" /></button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <button
        type="button"
        onClick={handleSave}
        disabled={saving}
        className="inline-flex items-center gap-2 bg-amber-600 text-white px-4 py-2 rounded-lg hover:bg-amber-500 disabled:opacity-50"
      >
        <Save className="w-4 h-4" />
        {saving ? 'Kaydediliyor...' : 'Kaydet'}
      </button>
      {message && <p className="text-sm text-amber-700">{message}</p>}
    </div>
  );
}
