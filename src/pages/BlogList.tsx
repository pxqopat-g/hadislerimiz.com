import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Calendar, ChevronLeft, ChevronRight, Eye, User } from 'lucide-react';
import { useSEO } from '../hooks/useSEO';
import { breadcrumbJsonLd } from '../utils/seoJsonLd';
import { PageHeader } from '../components/PageHeader/PageHeader';
import { PageShell } from '../components/PageShell/PageShell';
import { getBlogPosts, getBlogCategories } from '../services/blogService';
import type { BlogCategory, BlogPost } from '../types/api';

function formatDate(value: string | null): string {
  if (!value) return '';
  return new Date(value).toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function PostCard({ post }: { post: BlogPost }) {
  return (
    <article className="bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-xl transition-shadow">
      {post.cover_image && (
        <img
          src={post.cover_image}
          alt={post.title}
          loading="lazy"
          decoding="async"
          className="w-full h-48 object-cover"
        />
      )}
      <div className="p-6">
        <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500 mb-2">
          {post.published_at && (
            <p className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
              <time dateTime={post.published_at}>{formatDate(post.published_at)}</time>
            </p>
          )}
          {post.author_name && (
            <p className="flex items-center gap-1">
              <User className="w-3.5 h-3.5" />
              {post.author_name}
            </p>
          )}
          {typeof post.view_count === 'number' && post.view_count > 0 && (
            <p className="flex items-center gap-1">
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              {post.view_count.toLocaleString('tr-TR')}
            </p>
          )}
        </div>
        {post.category_name && post.category_slug && (
          <Link
            to={`/blog?kategori=${encodeURIComponent(post.category_slug)}`}
            className="inline-block text-xs font-medium text-amber-700 hover:underline mb-2"
          >
            {post.category_name}
          </Link>
        )}
        <h2 className="text-lg font-islamic font-semibold text-gray-900 mb-2">
          <Link to={`/blog/${post.slug}`} className="hover:text-amber-700 transition-colors">
            {post.title}
          </Link>
        </h2>
        {post.excerpt && <p className="text-sm text-gray-600 line-clamp-3">{post.excerpt}</p>}
        <Link
          to={`/blog/${post.slug}`}
          className="inline-block mt-4 text-sm font-medium text-amber-700 hover:text-amber-800"
        >
          Devamını oku →
        </Link>
      </div>
    </article>
  );
}

export function BlogList() {
  const [searchParams, setSearchParams] = useSearchParams();
  const categoryFilter = searchParams.get('kategori') ?? '';

  useSEO({
    title: 'Blog',
    description: 'Hadislerimiz.com blog yazıları — İslami bilgi ve duyurular.',
    canonical: '/blog',
    jsonLd: breadcrumbJsonLd([
      { name: 'Ana Sayfa', path: '/' },
      { name: 'Blog', path: '/blog' },
    ]),
  });

  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [categories, setCategories] = useState<BlogCategory[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getBlogCategories().then(setCategories).catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    setPage(1);
  }, [categoryFilter]);

  useEffect(() => {
    setLoading(true);
    getBlogPosts(page, 12, categoryFilter || undefined)
      .then((data) => {
        setPosts(data.posts);
        setTotalPages(data.pagination.total_pages);
      })
      .catch(() => setPosts([]))
      .finally(() => setLoading(false));
  }, [page, categoryFilter]);

  const selectCategory = (slug: string) => {
    if (slug) {
      setSearchParams({ kategori: slug });
    } else {
      setSearchParams({});
    }
  };

  return (
    <PageShell>
      <PageHeader title="Blog" subtitle="Bilgi yazıları ve duyurular." />

      {categories.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-8">
          <button
            type="button"
            onClick={() => selectCategory('')}
            className={`px-3 py-1.5 rounded-full text-sm transition-colors ${
              !categoryFilter
                ? 'bg-amber-600 text-white'
                : 'bg-white text-gray-600 border border-gray-200 hover:bg-amber-50'
            }`}
          >
            Tümü
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => selectCategory(cat.slug)}
              className={`px-3 py-1.5 rounded-full text-sm transition-colors ${
                categoryFilter === cat.slug
                  ? 'bg-amber-600 text-white'
                  : 'bg-white text-gray-600 border border-gray-200 hover:bg-amber-50'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <p className="text-gray-500 text-center py-12">Yükleniyor...</p>
      ) : posts.length === 0 ? (
        <p className="text-gray-500 text-center py-12">Henüz yayınlanmış yazı bulunmuyor.</p>
      ) : (
        <>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {posts.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-4 mt-10">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="p-2 rounded-lg border border-gray-200 disabled:opacity-40 hover:bg-amber-50"
                aria-label="Önceki sayfa"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <span className="text-sm text-gray-600">
                Sayfa {page} / {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="p-2 rounded-lg border border-gray-200 disabled:opacity-40 hover:bg-amber-50"
                aria-label="Sonraki sayfa"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          )}
        </>
      )}
    </PageShell>
  );
}
