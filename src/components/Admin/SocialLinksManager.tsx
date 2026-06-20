import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Save, Trash2 } from 'lucide-react';
import {
  getSocialLinkSettings,
  updateSocialLinkSettings,
  SOCIAL_PLATFORM_LABELS,
  type SocialLinkSetting,
  type SocialPlatform,
} from '../../services/siteService';

const PLATFORMS = Object.keys(SOCIAL_PLATFORM_LABELS) as SocialPlatform[];

function emptyLink(): SocialLinkSetting {
  return { platform: 'x', url: '', enabled: true };
}

export function SocialLinksManager() {
  const [links, setLinks] = useState<SocialLinkSetting[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    getSocialLinkSettings()
      .then(setLinks)
      .finally(() => setLoading(false));
  }, []);

  const move = (index: number, dir: -1 | 1) => {
    const next = index + dir;
    if (next < 0 || next >= links.length) return;
    const copy = [...links];
    [copy[index], copy[next]] = [copy[next], copy[index]];
    setLinks(copy);
  };

  const update = (index: number, patch: Partial<SocialLinkSetting>) => {
    setLinks((prev) => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  };

  const remove = (index: number) => {
    setLinks((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage(null);
    try {
      await updateSocialLinkSettings(links);
      setMessage('Kaydedildi.');
    } catch {
      setMessage('Kayıt başarısız.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p className="text-gray-500">Yükleniyor...</p>;

  return (
    <section className="bg-white border border-amber-100 rounded-xl shadow-sm p-6 max-w-3xl">
      <h2 className="text-lg font-semibold text-gray-900 mb-1">Sosyal Medya Linkleri</h2>
      <p className="text-sm text-gray-500 mb-4">
        Footer ve iletişim sayfasında gösterilecek sosyal medya hesapları.
      </p>

      <div className="space-y-3 mb-4">
        {links.map((link, i) => (
          <div
            key={i}
            className="flex flex-col sm:flex-row sm:items-center gap-2 p-3 bg-gray-50 border border-gray-100 rounded-lg"
          >
            <select
              value={link.platform}
              onChange={(e) => update(i, { platform: e.target.value as SocialPlatform })}
              className="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white"
            >
              {PLATFORMS.map((p) => (
                <option key={p} value={p}>
                  {SOCIAL_PLATFORM_LABELS[p]}
                </option>
              ))}
            </select>
            <input
              type="url"
              value={link.url}
              onChange={(e) => update(i, { url: e.target.value })}
              placeholder="https://..."
              className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm"
            />
            <label className="flex items-center gap-2 text-sm text-gray-700 whitespace-nowrap">
              <input
                type="checkbox"
                checked={link.enabled}
                onChange={(e) => update(i, { enabled: e.target.checked })}
                className="theme-checkbox"
              />
              Aktif
            </label>
            <div className="flex gap-1">
              <button type="button" onClick={() => move(i, -1)} className="p-1.5 text-gray-400 hover:text-gray-700">
                <ArrowUp className="w-4 h-4" />
              </button>
              <button type="button" onClick={() => move(i, 1)} className="p-1.5 text-gray-400 hover:text-gray-700">
                <ArrowDown className="w-4 h-4" />
              </button>
              <button type="button" onClick={() => remove(i)} className="p-1.5 text-red-400 hover:text-red-600">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => setLinks((prev) => [...prev, emptyLink()])}
          className="inline-flex items-center gap-2 px-3 py-2 text-sm border border-amber-200 rounded-lg text-amber-800 hover:bg-amber-50"
        >
          <Plus className="w-4 h-4" />
          Link Ekle
        </button>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center gap-2 bg-amber-600 text-white px-4 py-2 rounded-lg hover:bg-amber-500 disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Kaydediliyor...' : 'Kaydet'}
        </button>
      </div>
      {message && <p className="text-sm text-amber-700 mt-3">{message}</p>}
    </section>
  );
}
