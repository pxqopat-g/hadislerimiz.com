import React, { useEffect, useState } from 'react';
import { Plus, Save, Trash2, Pencil, X } from 'lucide-react';
import {
  getAdminBlogCategories,
  createBlogCategory,
  updateBlogCategory,
  deleteBlogCategory,
} from '../../services/blogService';
import type { BlogCategory } from '../../types/api';

interface CategoryForm {
  name: string;
  slug: string;
}

const emptyCategoryForm = (): CategoryForm => ({ name: '', slug: '' });

export function BlogCategoryManager() {
  const [categories, setCategories] = useState<BlogCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<CategoryForm>(emptyCategoryForm());
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    getAdminBlogCategories()
      .then(setCategories)
      .catch(() => setMessage('Kategoriler yüklenemedi.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyCategoryForm());
    setShowForm(true);
  };

  const openEdit = (cat: BlogCategory) => {
    setEditingId(cat.id);
    setForm({ name: cat.name, slug: cat.slug });
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const payload = {
        name: form.name.trim(),
        slug: form.slug.trim() || undefined,
      };
      if (editingId) {
        await updateBlogCategory(editingId, payload);
        setMessage('Kategori güncellendi.');
      } else {
        await createBlogCategory(payload);
        setMessage('Kategori oluşturuldu.');
      }
      setShowForm(false);
      load();
    } catch {
      setMessage('Kategori kaydı başarısız.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number, name: string) => {
    if (!window.confirm(`"${name}" kategorisini silmek istediğinize emin misiniz?`)) return;
    try {
      await deleteBlogCategory(id);
      setMessage('Kategori silindi.');
      load();
    } catch {
      setMessage('Silme başarısız.');
    }
  };

  if (loading) return <p className="text-gray-500 text-sm">Kategoriler yükleniyor...</p>;

  return (
    <div className="bg-white border border-amber-100 rounded-xl p-4 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-gray-900">Blog Kategorileri</h3>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-amber-100 text-amber-800 hover:bg-amber-200"
        >
          <Plus className="w-3.5 h-3.5" />
          Kategori Ekle
        </button>
      </div>

      {message && <p className="text-xs text-amber-700">{message}</p>}

      {showForm && (
        <form onSubmit={handleSubmit} className="border border-gray-200 rounded-lg p-3 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-800">
              {editingId ? 'Kategori Düzenle' : 'Yeni Kategori'}
            </span>
            <button type="button" onClick={() => setShowForm(false)} aria-label="Kapat">
              <X className="w-4 h-4 text-gray-500" />
            </button>
          </div>
          <input
            required
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            placeholder="Kategori adı"
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
          />
          <input
            value={form.slug}
            onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
            placeholder="Slug (opsiyonel)"
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium bg-amber-600 text-white disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Kaydediliyor…' : 'Kaydet'}
          </button>
        </form>
      )}

      {categories.length === 0 ? (
        <p className="text-xs text-gray-500">Henüz kategori yok.</p>
      ) : (
        <ul className="space-y-1">
          {categories.map((cat) => (
            <li
              key={cat.id}
              className="flex items-center justify-between gap-2 text-sm py-1.5 px-2 rounded hover:bg-gray-50"
            >
              <span className="text-gray-800">{cat.name}</span>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => openEdit(cat)}
                  className="p-1 text-gray-500 hover:text-gray-700"
                  aria-label="Düzenle"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(cat.id, cat.name)}
                  className="p-1 text-red-500 hover:text-red-700"
                  aria-label="Sil"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
