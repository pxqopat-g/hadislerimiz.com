import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Library, ChevronRight, BookOpen } from 'lucide-react';
import { useSEO } from '../hooks/useSEO';
import { getCollections } from '../services/tagService';
import type { HadithTag } from '../types/tag';
import { PageHeader } from '../components/PageHeader/PageHeader';
import { PageShell } from '../components/PageShell/PageShell';

export function Sources() {
  const [collections, setCollections] = useState<HadithTag[]>([]);
  const [loading, setLoading] = useState(true);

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
          subtitle="Koleksiyonları keşfedin, bölümlere inin ve hadislere ulaşın. Bir koleksiyona tıklayarak başlayın."
        />

        {loading ? (
          <SourceGridSkeleton />
        ) : collections.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {collections.map((c) => (
              <CollectionCard key={c.id} collection={c} />
            ))}
          </div>
        )}
    </PageShell>
  );
}

function CollectionCard({ collection }: { collection: HadithTag }) {
  const hasHadiths = collection.hadith_count > 0;

  return (
    <Link
      to={`/kaynaklar/${collection.slug}`}
      className="group relative bg-white rounded-2xl border border-amber-100 p-6 hover:border-amber-300 hover:shadow-lg transition-all duration-200 flex items-start gap-4"
    >
      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-100 to-amber-50 flex items-center justify-center flex-shrink-0 group-hover:from-amber-200 group-hover:to-amber-100 transition-colors">
        <Library className="w-6 h-6 text-amber-700" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-lg font-islamic text-gray-900 group-hover:text-amber-700 transition-colors">
            {collection.name}
          </h3>
          <ChevronRight className="w-4 h-4 text-amber-300 group-hover:text-amber-600 group-hover:translate-x-0.5 transition-all flex-shrink-0" />
        </div>
        <div className="mt-2 flex items-center gap-2 text-xs">
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full ${
              hasHadiths
                ? 'bg-amber-50 text-amber-800'
                : 'bg-gray-50 text-gray-400'
            }`}
          >
            <BookOpen className="w-3 h-3" />
            {hasHadiths ? `${collection.hadith_count} hadis` : 'Henüz hadis yok'}
          </span>
        </div>
      </div>
    </Link>
  );
}

function SourceGridSkeleton() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="h-24 rounded-2xl bg-white/50 animate-pulse border border-amber-100" />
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
