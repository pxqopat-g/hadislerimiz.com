import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams, Navigate } from 'react-router-dom';
import { ChevronRight, ChevronLeft, BookOpen, Search } from 'lucide-react';
import { useSEO } from '../hooks/useSEO';
import { breadcrumbJsonLd } from '../utils/seoJsonLd';
import { PageHeader } from '../components/PageHeader/PageHeader';
import { PageShell } from '../components/PageShell/PageShell';
import {
  getBooksForCollection,
  getCollectionBySlug,
} from '../services/tagService';
import type { HadithTag } from '../types/tag';
import { getSourceCover } from '../constants/sourceCovers';

export function CollectionDetail() {
  const { collectionSlug } = useParams<{ collectionSlug: string }>();
  const [collection, setCollection] = useState<HadithTag | null>(null);
  const [books, setBooks] = useState<HadithTag[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [query, setQuery] = useState('');

  useSEO({
    title: collection
      ? `${collection.name} - Hadis Kaynağı`
      : 'Hadis Kaynağı',
    description: collection
      ? `${collection.name} koleksiyonuna ait bölümleri ve hadis-i şerifleri inceleyin.`
      : 'Hadis kaynağı bölümleri.',
    canonical: collectionSlug ? `/kaynaklar/${collectionSlug}` : undefined,
    jsonLd: collection
      ? breadcrumbJsonLd([
          { name: 'Ana Sayfa', path: '/' },
          { name: 'Kaynaklar', path: '/kaynaklar' },
          { name: collection.name, path: `/kaynaklar/${collection.slug}` },
        ])
      : undefined,
  });

  useEffect(() => {
    if (!collectionSlug) return;
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        const c = await getCollectionBySlug(collectionSlug);
        if (cancelled) return;
        if (!c) {
          setNotFound(true);
          return;
        }
        setCollection(c);
        const bs = await getBooksForCollection(c.id);
        if (!cancelled) setBooks(bs);
      } catch (err) {
        console.error('Failed to load collection:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [collectionSlug]);

  const filteredBooks = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('tr');
    if (!q) return books;
    return books.filter((b) => b.name.toLocaleLowerCase('tr').includes(q));
  }, [books, query]);

  if (notFound) return <Navigate to="/kaynaklar" replace />;

  const coverSrc = collection ? getSourceCover(collection.slug, collection.name) : null;

  return (
    <PageShell>
        <nav className="flex items-center gap-1.5 text-sm text-amber-700 mb-6">
          <Link to="/kaynaklar" className="hover:text-amber-900 transition-colors inline-flex items-center gap-1">
            <ChevronLeft className="w-4 h-4" />
            Kaynaklar
          </Link>
        </nav>

        {coverSrc && (
          <div className="mb-6 flex justify-center sm:justify-start">
            <img
              src={coverSrc}
              alt={`${collection?.name ?? 'Kaynak'} kapak görseli`}
              className="w-32 sm:w-40 rounded-lg shadow-md border border-amber-100 object-cover aspect-[3/4]"
              loading="lazy"
              decoding="async"
            />
          </div>
        )}

        <PageHeader
          title={collection?.name ?? '...'}
          subtitle={
            collection
              ? `${collection.hadith_count} hadis · ${books.length} bölüm`
              : undefined
          }
        />

        {books.length > 6 && (
          <div className="relative mb-6">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
            <input
              type="search"
              name="book-filter"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Bölüm ara..."
              autoComplete="off"
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-amber-100 rounded-xl text-gray-800 placeholder-gray-400 focus:outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100 transition-all"
            />
          </div>
        )}

        {loading ? (
          <BooksGridSkeleton />
        ) : filteredBooks.length === 0 ? (
          <EmptyBooks hasQuery={query.trim().length > 0} />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {filteredBooks.map((b) => (
              <BookCard key={b.id} book={b} />
            ))}
          </div>
        )}
    </PageShell>
  );
}

function BookCard({ book }: { book: HadithTag }) {
  return (
    <Link
      to={`/kaynaklar/kitap/${book.slug}`}
      className="group bg-white rounded-xl border border-amber-100 p-4 hover:border-amber-300 hover:shadow-md transition-all duration-200 flex items-center gap-3"
    >
      <div className="w-9 h-9 rounded-lg bg-amber-50 flex items-center justify-center flex-shrink-0 group-hover:bg-amber-100 transition-colors">
        <BookOpen className="w-4 h-4 text-amber-600" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="font-islamic text-gray-900 text-sm group-hover:text-amber-700 transition-colors truncate">
          {book.name}
        </div>
        <div className="text-xs text-gray-500 mt-0.5">{book.hadith_count} hadis</div>
      </div>
      <ChevronRight className="w-4 h-4 text-amber-300 group-hover:text-amber-600 group-hover:translate-x-0.5 transition-all flex-shrink-0" />
    </Link>
  );
}

function BooksGridSkeleton() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
      {Array.from({ length: 9 }).map((_, i) => (
        <div key={i} className="h-16 rounded-xl bg-white/50 animate-pulse border border-amber-100" />
      ))}
    </div>
  );
}

function EmptyBooks({ hasQuery }: { hasQuery: boolean }) {
  return (
    <div className="bg-white rounded-2xl border border-amber-100 p-10 text-center">
      <BookOpen className="w-10 h-10 text-amber-400 mx-auto mb-3" />
      <p className="text-gray-600">
        {hasQuery
          ? 'Aramanızla eşleşen bölüm bulunamadı.'
          : 'Bu koleksiyona ait bölüm henüz eklenmemiş.'}
      </p>
    </div>
  );
}
