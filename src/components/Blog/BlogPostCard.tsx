import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Eye, User } from 'lucide-react';
import type { BlogPost } from '../../types/api';

function formatDate(value: string | null): string {
  if (!value) return '';
  return new Date(value).toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

interface BlogPostCardProps {
  post: BlogPost;
  imageZoomOnHover?: boolean;
}

export function BlogPostCard({ post, imageZoomOnHover = false }: BlogPostCardProps) {
  const coverImage = post.cover_image ? (
    <img
      src={post.cover_image}
      alt={post.title}
      loading="lazy"
      decoding="async"
      className={`w-full h-48 object-cover ${
        imageZoomOnHover ? 'transition-transform duration-300 group-hover:scale-105' : ''
      }`}
    />
  ) : null;

  return (
    <article
      className={`bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-xl transition-shadow ${
        imageZoomOnHover ? 'group' : ''
      }`}
    >
      {coverImage &&
        (imageZoomOnHover ? (
          <Link to={`/blog/${post.slug}`} className="block overflow-hidden">
            {coverImage}
          </Link>
        ) : (
          coverImage
        ))}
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

function BlogPostCardSkeleton() {
  return (
    <div className="bg-white rounded-xl shadow-lg overflow-hidden animate-pulse">
      <div className="w-full h-48 bg-gray-200" />
      <div className="p-6 space-y-3">
        <div className="h-3 w-24 bg-gray-200 rounded" />
        <div className="h-5 w-full bg-gray-200 rounded" />
        <div className="h-4 w-full bg-gray-100 rounded" />
        <div className="h-4 w-3/4 bg-gray-100 rounded" />
      </div>
    </div>
  );
}

export function BlogPostCardSkeletonGrid({ count = 3 }: { count?: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <BlogPostCardSkeleton key={i} />
      ))}
    </>
  );
}
