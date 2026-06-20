import React, { useEffect, useState } from 'react';
import { Plus, Save, Trash2, Pencil, X } from 'lucide-react';
import {
  getAdminBlogPosts,
  getAdminBlogCategories,
  createBlogPost,
  updateBlogPost,
  deleteBlogPost,
} from '../../services/blogService';
import type { AdminBlogPost, BlogCategory } from '../../types/api';
import { BlogMarkdownEditor } from './BlogMarkdownEditor';
import { BlogCategoryManager } from './BlogCategoryManager';
import { BlogCoverField } from './BlogCoverField';
import { prepareBlogContentForStorage } from '../../utils/blogContentUtils';

interface PostForm {
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  cover_image: string;
  status: 'draft' | 'published';
  category_id: string;
}

const emptyForm = (): PostForm => ({
  title: '',
  slug: '',
  excerpt: '',
  content: '',
  cover_image: '',
  status: 'draft',
  category_id: '',
});

export function BlogPostManager() {
  const [posts, setPosts] = useState<AdminBlogPost[]>([]);
  const [categories, setCategories] = useState<BlogCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<PostForm>(emptyForm());
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    Promise.all([getAdminBlogPosts(), getAdminBlogCategories()])
      .then(([postsData, categoriesData]) => {
        setPosts(postsData);
        setCategories(categoriesData);
      })
      .catch(() => setMessage('Yazılar yüklenemedi.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm());
    setShowForm(true);
  };

  const openEdit = (post: AdminBlogPost) => {
    setEditingId(post.id);
    setForm({
      title: post.title,
      slug: post.slug,
      excerpt: post.excerpt ?? '',
      content: prepareBlogContentForStorage(post.content),
      cover_image: post.cover_image ?? '',
      status: post.status,
      category_id: post.category_id ? String(post.category_id) : '',
    });
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const payload = {
        title: form.title.trim(),
        slug: form.slug.trim() || undefined,
        excerpt: form.excerpt.trim() || null,
        content: prepareBlogContentForStorage(form.content),
        cover_image: form.cover_image.trim() || null,
        status: form.status,
        category_id: form.category_id ? parseInt(form.category_id, 10) : null,
      };

      if (editingId) {
        await updateBlogPost(editingId, payload);
        setMessage('Yazı güncellendi.');
      } else {
        await createBlogPost(payload);
        setMessage('Yazı oluşturuldu.');
      }
      closeForm();
      load();
    } catch {
      setMessage('Kayıt başarısız.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number, title: string) => {
    if (!window.confirm(`"${title}" yazısını silmek istediğinize emin misiniz?`)) return;
    try {
      await deleteBlogPost(id);
      setMessage('Yazı silindi.');
      load();
    } catch {
      setMessage('Silme başarısız.');
    }
  };

  if (loading) return <p className="text-gray-500">Yükleniyor...</p>;

  return (
    <div className="space-y-6">
      <BlogCategoryManager />

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium bg-amber-600 text-white hover:bg-amber-500"
        >
          <Plus className="w-4 h-4" />
          Yeni Yazı
        </button>
        {message && <p className="text-sm text-amber-700">{message}</p>}
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white border border-amber-200 rounded-xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900">
              {editingId ? 'Yazıyı Düzenle' : 'Yeni Blog Yazısı'}
            </h3>
            <button type="button" onClick={closeForm} aria-label="Kapat" className="p-1 text-gray-500 hover:text-gray-700">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block md:col-span-2">
              <span className="text-sm text-gray-600">Başlık</span>
              <input
                required
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
              />
            </label>
            <label className="block">
              <span className="text-sm text-gray-600">Slug (boş bırakılırsa otomatik)</span>
              <input
                value={form.slug}
                onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
              />
            </label>
            <label className="block">
              <span className="text-sm text-gray-600">Durum</span>
              <select
                value={form.status}
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as 'draft' | 'published' }))}
                className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
              >
                <option value="draft">Taslak</option>
                <option value="published">Yayında</option>
              </select>
            </label>
            <label className="block md:col-span-2">
              <span className="text-sm text-gray-600">Kategori</span>
              <select
                value={form.category_id}
                onChange={(e) => setForm((f) => ({ ...f, category_id: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
              >
                <option value="">Kategori seçin (opsiyonel)</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block md:col-span-2">
              <span className="text-sm text-gray-600">Özet</span>
              <textarea
                value={form.excerpt}
                onChange={(e) => setForm((f) => ({ ...f, excerpt: e.target.value }))}
                rows={2}
                className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm resize-y"
              />
            </label>
            <div className="block md:col-span-2">
              <BlogCoverField
                slug={form.slug}
                title={form.title}
                value={form.cover_image}
                onChange={(cover_image) => setForm((f) => ({ ...f, cover_image }))}
              />
            </div>
            <div className="block md:col-span-2">
              <span className="text-sm text-gray-600 block mb-1">İçerik</span>
              <BlogMarkdownEditor
                value={form.content}
                onChange={(content) => setForm((f) => ({ ...f, content }))}
              />
            </div>
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={saving || !form.content.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium bg-amber-600 text-white hover:bg-amber-500 disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Kaydediliyor…' : editingId ? 'Güncelle' : 'Oluştur'}
            </button>
            <button type="button" onClick={closeForm} className="px-4 py-2 rounded-lg text-sm text-gray-600 hover:bg-gray-100">
              İptal
            </button>
          </div>
        </form>
      )}

      <div className="bg-white border border-amber-100 rounded-xl shadow-sm overflow-x-auto">
        <table className="w-full text-sm min-w-[640px]">
          <thead className="bg-gray-50">
            <tr>
              <th className="text-left px-4 py-3 text-gray-600 font-medium">Başlık</th>
              <th className="text-left px-4 py-3 text-gray-600 font-medium">Kategori</th>
              <th className="text-left px-4 py-3 text-gray-600 font-medium">Yazar</th>
              <th className="text-left px-4 py-3 text-gray-600 font-medium">Durum</th>
              <th className="text-left px-4 py-3 text-gray-600 font-medium">Okunma</th>
              <th className="text-left px-4 py-3 text-gray-600 font-medium">Tarih</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {posts.map((post) => (
              <tr key={post.id} className="border-t border-gray-100">
                <td className="px-4 py-3 font-medium text-gray-900">{post.title}</td>
                <td className="px-4 py-3 text-gray-500">{post.category_name ?? '—'}</td>
                <td className="px-4 py-3 text-gray-500">{post.author_name ?? '—'}</td>
                <td className="px-4 py-3">
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full ${
                      post.status === 'published'
                        ? 'bg-green-100 text-green-800'
                        : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {post.status === 'published' ? 'Yayında' : 'Taslak'}
                  </span>
                </td>
                <td className="px-4 py-3 text-gray-500 tabular-nums">
                  {(post.view_count ?? 0).toLocaleString('tr-TR')}
                </td>
                <td className="px-4 py-3 text-gray-500 whitespace-nowrap">
                  {post.published_at
                    ? new Date(post.published_at).toLocaleDateString('tr-TR')
                    : new Date(post.created_at).toLocaleDateString('tr-TR')}
                </td>
                <td className="px-4 py-3">
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(post)}
                      className="p-1.5 rounded-lg text-gray-600 hover:bg-gray-100"
                      aria-label="Düzenle"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(post.id, post.title)}
                      className="p-1.5 rounded-lg text-red-600 hover:bg-red-50"
                      aria-label="Sil"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {posts.length === 0 && (
          <p className="px-4 py-8 text-center text-gray-500">Henüz blog yazısı yok.</p>
        )}
      </div>
    </div>
  );
}
