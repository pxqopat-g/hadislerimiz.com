import React, { useEffect, useState } from 'react';
import { getAdminTags, updateTag, deleteTag, createTag } from '../../services/adminService';
import type { HadithTag } from '../../types/tag';

export function TagManager() {
  const [tags, setTags] = useState<HadithTag[]>([]);
  const [filter, setFilter] = useState('');
  const [form, setForm] = useState({
    name: '',
    slug: '',
    type: 'collection' as 'collection' | 'book' | 'narrator',
    parent_id: '',
  });

  const load = async () => {
    const data = (await getAdminTags(filter || undefined)) as HadithTag[];
    setTags(data);
  };

  useEffect(() => {
    load();
  }, [filter]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await createTag({
      name: form.name,
      slug: form.slug,
      type: form.type,
      parent_id: form.parent_id ? parseInt(form.parent_id, 10) : null,
    });
    setForm({ name: '', slug: '', type: 'collection', parent_id: '' });
    await load();
  };

  return (
    <div className="space-y-6">
      <div className="flex gap-4">
        <select value={filter} onChange={(e) => setFilter(e.target.value)} className="border rounded px-3 py-2">
          <option value="">Tüm tipler</option>
          <option value="collection">Koleksiyon</option>
          <option value="book">Kitap</option>
          <option value="narrator">Nakleden</option>
        </select>
      </div>

      <form onSubmit={handleCreate} className="bg-white rounded-xl shadow p-6 grid md:grid-cols-5 gap-4">
        <input placeholder="Ad" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required className="border rounded px-3 py-2" />
        <input placeholder="Slug" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} required className="border rounded px-3 py-2" />
        <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as typeof form.type })} className="border rounded px-3 py-2">
          <option value="collection">Koleksiyon</option>
          <option value="book">Kitap</option>
          <option value="narrator">Nakleden</option>
        </select>
        <input placeholder="Parent ID" value={form.parent_id} onChange={(e) => setForm({ ...form, parent_id: e.target.value })} className="border rounded px-3 py-2" />
        <button type="submit" className="bg-amber-600 text-white rounded">Ekle</button>
      </form>

      <div className="bg-white rounded-xl shadow overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-2 text-left">Ad</th>
              <th className="px-4 py-2 text-left">Tip</th>
              <th className="px-4 py-2 text-left">Hadis</th>
              <th className="px-4 py-2"></th>
            </tr>
          </thead>
          <tbody>
            {tags.map((t) => (
              <tr key={t.id} className="border-t">
                <td className="px-4 py-2">
                  <input
                    defaultValue={t.name}
                    onBlur={(e) => updateTag(t.id, { name: e.target.value }).then(load)}
                    className="border rounded px-2 py-1 w-full"
                  />
                </td>
                <td className="px-4 py-2">{t.type}</td>
                <td className="px-4 py-2">{t.hadith_count}</td>
                <td className="px-4 py-2">
                  <button onClick={() => deleteTag(t.id).then(load)} className="text-red-600 text-xs">Sil</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
