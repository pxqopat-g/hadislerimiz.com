import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Library, ChevronRight, BookOpen } from 'lucide-react';
import { useSEO } from '../hooks/useSEO';
import { getCollections } from '../services/tagService';
import type { HadithTag } from '../types/tag';
import { PageHeader } from '../components/PageHeader/PageHeader';
import { PageShell } from '../components/PageShell/PageShell';
import { getSourceCover, sortCollectionsByKutub } from '../constants/sourceCovers';

export function Sources() {
  const [collections, setCollections] = useState<HadithTag[]>([]);
  const [loading, setLoading] = useState(true);

  const sortedCollections = useMemo(() => sortCollectionsByKutub(collections), [collections]);

  useSEO({
    title: 'Hadis Kaynakları',
    description:
      'Kütüb-i Sitte başta olmak üzere hadis-i şeriflerin ana kaynak koleksiyonları. Bir koleksiyona tıklayarak altındaki bölümleri ve hadisleri inceleyin.',
    canonical: '/kaynaklar',
  });

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const data = await getCollections();
        setCollections(data);
      } catch (err) {
        console.error('Failed to load collections:', err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <PageShell variant="wide">
      <PageHeader
        title="Hadis Kaynakları"
        subtitle="Kütüb-i Sitte ve diğer koleksiyonları keşfedin. Bir kaynağa tıklayarak bölümlere ve hadislere ulaşın."
      />

      {loading ? (
        <SourceGridSkeleton />
      ) : sortedCollections.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
          {sortedCollections.map((c) => (
            <CollectionCard key={c.id} collection={c} />
          ))}
        </div>
      )}
    </PageShell>
  );
}

function CollectionCard({ collection }: { collection: HadithTag }) {
  const hasHadiths = collection.hadith_count > 0;
  const coverSrc = getSourceCover(collection.slug, collection.name);

  return (
    <Link
      to={`/kaynaklar/${collection.slug}`}
      className="source-cover-card group relative flex flex-col overflow-hidden rounded-2xl border border-amber-100 bg-white hover:border-amber-300 hover:shadow-xl transition-all duration-300"
    >
      <div className="relative aspect-[3/4] overflow-hidden bg-gradient-to-br from-amber-50 to-amber-100/80">
        {coverSrc ? (
          <img
            src={coverSrc}
            alt={`${collection.name} kapak görseli`}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            loading="lazy"
            decoding="async"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <Library className="w-14 h-14 text-amber-400/70" aria-hidden="true" />
          </div>
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-base md:text-lg font-islamic text-gray-900 group-hover:text-amber-700 transition-colors leading-snug">
            {collection.name}
          </h3>
          <ChevronRight className="w-4 h-4 text-amber-300 group-hover:text-amber-600 group-hover:translate-x-0.5 transition-all flex-shrink-0 mt-1" />
        </div>
        <span
          className={`inline-flex w-fit items-center gap-1 px-2 py-0.5 rounded-full text-xs ${
            hasHadiths ? 'bg-amber-50 text-amber-800' : 'bg-gray-50 text-gray-400'
          }`}
        >
          <BookOpen className="w-3 h-3" aria-hidden="true" />
          {hasHadiths ? `${collection.hadith_count} hadis` : 'Henüz hadis yok'}
        </span>
      </div>
    </Link>
  );
}

function SourceGridSkeleton() {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="rounded-2xl overflow-hidden border border-amber-100 animate-pulse">
          <div className="aspect-[3/4] bg-amber-50/60" />
          <div className="h-16 bg-white/50" />
        </div>
      ))}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="bg-white rounded-2xl border border-amber-100 p-10 text-center">
      <Library className="w-10 h-10 text-amber-400 mx-auto mb-3" />
      <p className="text-gray-600">Henüz kaynak bulunmuyor.</p>
    </div>
  );
}
