import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getBlogPosts } from '../../services/blogService';
import type { BlogPost } from '../../types/api';
import { BlogPostCard, BlogPostCardSkeletonGrid } from './BlogPostCard';

export function HomeBlogSection() {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setLoading(true);
    setFailed(false);
    getBlogPosts(1, 3)
      .then((data) => setPosts(data.posts))
      .catch((error) => {
        console.error('Failed to load blog posts:', error);
        setFailed(true);
        setPosts([]);
      })
      .finally(() => setLoading(false));
  }, []);

  if (!loading && (failed || posts.length === 0)) {
    return null;
  }

  return (
    <section className="mb-16">
      <div className="text-center mb-12">
        <h2 className="text-3xl font-islamic font-bold theme-section-title mb-3">
          Blogdan Son Yazılar
        </h2>
        <p className="text-gray-600 max-w-2xl mx-auto">
          Hadislerimiz.com blogundan güncel yazılar ve duyurular.
        </p>
        <div className="flex items-center justify-center gap-3 mt-4">
          <span className="h-px w-12 bg-gradient-to-r from-transparent to-amber-400/80" />
          <span className="text-amber-500/90 text-sm select-none" aria-hidden="true">
            ۞
          </span>
          <span className="h-px w-12 bg-gradient-to-l from-transparent to-amber-400/80" />
        </div>
        <Link
          to="/blog"
          className="inline-block mt-4 text-sm font-medium text-amber-700 hover:text-amber-800"
        >
          Tüm yazılar →
        </Link>
      </div>

      <div className="grid gap-8 md:grid-cols-3">
        {loading ? (
          <BlogPostCardSkeletonGrid count={3} />
        ) : (
          posts.map((post) => (
            <BlogPostCard key={post.id} post={post} imageZoomOnHover />
          ))
        )}
      </div>
    </section>
  );
}
