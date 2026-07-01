import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Eye, User } from 'lucide-react';
import { useSEO } from '../hooks/useSEO';
import { breadcrumbJsonLd } from '../utils/seoJsonLd';
import { PageShell } from '../components/PageShell/PageShell';
import { BlogContent } from '../components/Blog/BlogContent';
import { ShareMenu } from '../components/ShareMenu';
import { ImageLightbox, type LightboxImage } from '../components/ImageLightbox';
import { getBlogPost, recordBlogView } from '../services/blogService';
import type { BlogPost } from '../types/api';

const BASE_URL = 'https://www.hadislerimiz.com';
const DEFAULT_OG_IMAGE = `${BASE_URL}/pictures/og-default.png`;

function formatDate(value: string | null): string {
  if (!value) return '';
  return new Date(value).toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function formatViewCount(count: number): string {
  return count.toLocaleString('tr-TR');
}

function viewSessionKey(slug: string): string {
  return `blog-view:${slug}`;
}

export function BlogPostPage() {
  const { slug } = useParams<{ slug: string }>();
  const [post, setPost] = useState<(BlogPost & { content: string }) | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [coverLightbox, setCoverLightbox] = useState<LightboxImage | null>(null);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setError(false);
    getBlogPost(slug)
      .then(setPost)
      .catch(() => {
        setPost(null);
        setError(true);
      })
      .finally(() => setLoading(false));
  }, [slug]);

  useEffect(() => {
    if (!slug || !post) return;
    if (sessionStorage.getItem(viewSessionKey(slug))) return;

    sessionStorage.setItem(viewSessionKey(slug), '1');
    recordBlogView(slug)
      .then(({ view_count }) => {
        setPost((prev) => (prev ? { ...prev, view_count } : prev));
      })
      .catch(() => {
        sessionStorage.removeItem(viewSessionKey(slug));
      });
  }, [slug, post?.id]);

  const blogJsonLd = post
    ? [
        {
          '@context': 'https://schema.org',
          '@type': 'BlogPosting',
          headline: post.title,
          description: post.excerpt ?? undefined,
          image: post.cover_image
            ? (post.cover_image.startsWith('http') ? post.cover_image : `${BASE_URL}${post.cover_image.startsWith('/') ? '' : '/'}${post.cover_image}`)
            : DEFAULT_OG_IMAGE,
          datePublished: post.published_at ?? undefined,
          author: post.author_name ? { '@type': 'Person', name: post.author_name } : undefined,
          publisher: {
            '@type': 'Organization',
            name: 'Hadislerimiz.com',
            logo: { '@type': 'ImageObject', url: DEFAULT_OG_IMAGE },
          },
          url: `${BASE_URL}/blog/${post.slug}`,
        },
        breadcrumbJsonLd([
          { name: 'Ana Sayfa', path: '/' },
          { name: 'Blog', path: '/blog' },
          { name: post.title, path: `/blog/${post.slug}` },
        ]),
      ]
    : undefined;

  useSEO({
    title: post?.title ?? 'Blog Yazısı',
    description: post?.excerpt ?? undefined,
    canonical: slug ? `/blog/${slug}` : '/blog',
    ogType: 'article',
    ogImage: post?.cover_image ?? undefined,
    jsonLd: blogJsonLd,
  });

  if (loading) {
    return (
      <PageShell>
        <p className="text-gray-500 text-center py-12">Yükleniyor...</p>
      </PageShell>
    );
  }

  if (error || !post) {
    return (
      <PageShell>
        <div className="text-center py-12">
          <p className="text-gray-600 mb-4">Yazı bulunamadı.</p>
          <Link to="/blog" className="text-amber-700 hover:text-amber-800 font-medium">
            Blog listesine dön
          </Link>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <article className="max-w-3xl mx-auto">
        <Link
          to="/blog"
          className="inline-flex items-center gap-2 text-sm text-amber-700 hover:text-amber-800 mb-6"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Tüm yazılar
        </Link>

        <header className="mb-8">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
            <div className="flex flex-wrap items-center gap-3 text-sm text-gray-500 min-w-0">
              {post.published_at && (
                <p className="flex items-center gap-1.5">
                  <Calendar className="w-4 h-4" aria-hidden="true" />
                  <time dateTime={post.published_at}>{formatDate(post.published_at)}</time>
                </p>
              )}
              {post.author_name && (
                <p className="flex items-center gap-1.5">
                  <User className="w-4 h-4" aria-hidden="true" />
                  {post.author_name}
                </p>
              )}
              {post.category_slug && post.category_name && (
                <Link
                  to={`/blog?kategori=${encodeURIComponent(post.category_slug)}`}
                  className="text-amber-700 hover:underline"
                >
                  {post.category_name}
                </Link>
              )}
              {typeof post.view_count === 'number' && post.view_count > 0 && (
                <p className="flex items-center gap-1.5">
                  <Eye className="w-4 h-4" aria-hidden="true" />
                  <span>{formatViewCount(post.view_count)} okunma</span>
                </p>
              )}
            </div>
            <ShareMenu
              variant="button"
              blog={{ slug: post.slug, title: post.title }}
              excerpt={post.excerpt ?? undefined}
            />
          </div>
          <h1 className="text-3xl font-islamic font-bold text-gray-900">{post.title}</h1>
          {post.excerpt && <p className="mt-3 text-lg text-gray-600">{post.excerpt}</p>}
        </header>

        {post.cover_image && (
          <button
            type="button"
            onClick={() =>
              setCoverLightbox({ src: post.cover_image!, alt: post.title })
            }
            className="block w-full mb-8 rounded-xl overflow-hidden shadow-lg cursor-zoom-in group text-left"
            aria-label={`${post.title} — büyütmek için tıklayın`}
          >
            <img
              src={post.cover_image}
              alt={post.title}
              decoding="async"
              className="w-full max-h-96 object-cover transition-transform duration-200 group-hover:scale-[1.02]"
            />
          </button>
        )}

        <BlogContent content={post.content} />
        <ImageLightbox image={coverLightbox} onClose={() => setCoverLightbox(null)} />
      </article>
    </PageShell>
  );
}
