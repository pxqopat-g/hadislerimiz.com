import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { getCategories } from '../../services/categoryService';
import {
  createCategory,
  deleteCategory,
  updateCategory,
} from '../../services/adminService';
import type { Category } from '../../types/api';

export function CategoryManager() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [form, setForm] = useState({ id: '', name: '', slug: '', parent_id: '' });

  const load = async () => {
    setCategories(await getCategories());
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await createCategory({
      id: parseInt(form.id, 10),
      name: form.name,
      slug: form.slug,
      parent_id: form.parent_id ? parseInt(form.parent_id, 10) : null,
    });
    setForm({ id: '', name: '', slug: '', parent_id: '' });
    await load();
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleCreate} className="bg-white rounded-xl shadow p-6 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <input
          placeholder="ID"
          value={form.id}
          onChange={(e) => setForm({ ...form, id: e.target.value })}
          required
          className="border rounded-lg px-3 py-2"
        />
        <input
          placeholder="Ad"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          required
          className="border rounded-lg px-3 py-2"
        />
        <input
          placeholder="Slug"
          value={form.slug}
          onChange={(e) => setForm({ ...form, slug: e.target.value })}
          required
          className="border rounded-lg px-3 py-2"
        />
        <input
          placeholder="Üst kategori ID (opsiyonel)"
          value={form.parent_id}
          onChange={(e) => setForm({ ...form, parent_id: e.target.value })}
          className="border rounded-lg px-3 py-2"
        />
        <button type="submit" className="sm:col-span-2 lg:col-span-4 bg-amber-600 hover:bg-amber-500 text-white py-2.5 rounded-lg flex items-center justify-center gap-2">
          <Plus className="w-4 h-4" /> Kategori Ekle
        </button>
      </form>

      <div className="bg-white rounded-xl shadow overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left">ID</th>
              <th className="px-4 py-3 text-left min-w-[220px]">Ad</th>
              <th className="px-4 py-3 text-left min-w-[180px]">Slug</th>
              <th className="px-4 py-3 text-left min-w-[280px]">Açıklama (SEO)</th>
              <th className="px-4 py-3 text-left">Parent</th>
              <th className="px-4 py-3 text-left">Hadis</th>
              <th className="px-4 py-3 w-12"></th>
            </tr>
          </thead>
          <tbody>
            {categories.map((c) => (
              <tr key={c.id} className="border-t border-slate-700">
                <td className="px-4 py-3">{c.id}</td>
                <td className="px-4 py-3 min-w-[220px]">
                  <input
                    defaultValue={c.name}
                    onBlur={(e) => updateCategory(c.id, { name: e.target.value }).then(load)}
                    className="border rounded-lg px-2 py-1.5 w-full min-w-[200px]"
                  />
                </td>
                <td className="px-4 py-3 min-w-[180px] break-all">{c.slug}</td>
                <td className="px-4 py-3 min-w-[280px]">
                  <textarea
                    defaultValue={c.description ?? ''}
                    onBlur={(e) => updateCategory(c.id, { description: e.target.value }).then(load)}
                    rows={2}
                    placeholder="Bu konudaki hadisler için kısa giriş metni..."
                    className="border rounded-lg px-2 py-1.5 w-full min-w-[260px]"
                  />
                </td>
                <td className="px-4 py-2">{c.parent_id ?? '—'}</td>
                <td className="px-4 py-2">{c.hadith_count}</td>
                <td className="px-4 py-2">
                  <button
                    onClick={() => deleteCategory(c.id).then(load)}
                    className="text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
