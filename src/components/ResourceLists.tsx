import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Tags, Users } from 'lucide-react';
import { getCategories, categoryPath } from '../services/categoryService';
import { getTopTags } from '../services/tagService';
import type { Category } from '../types/api';
import type { HadithTag } from '../types/tag';

type ListItem = { key: string | number; name: string; to: string; count?: number };

export function ResourceLists() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [collections, setCollections] = useState<HadithTag[]>([]);
  const [narrators, setNarrators] = useState<HadithTag[]>([]);

  useEffect(() => {
    const fetchAll = async () => {
      const [cats, cols, nars] = await Promise.all([
        getCategories(),
        getTopTags('collection', 5),
        getTopTags('narrator', 5),
      ]);

      setCategories(cats.filter((c) => c.parent_id === 1).slice(0, 5));
      setCollections(cols);
      setNarrators(nars);
    };

    fetchAll();
  }, []);

  const renderList = (
    title: string,
    icon: React.ReactNode,
    items: ListItem[],
    footerLink?: { to: string; label: string }
  ) => (
    <div className="group/card theme-card relative overflow-hidden rounded-2xl shadow-md hover:shadow-lg transition-shadow duration-300">
      <div className="absolute top-0 right-0 w-32 h-32 bg-amber-400/5 rounded-full -translate-y-1/2 translate-x-1/2 pointer-events-none" />
      <div className="p-6 relative">
        <div className="flex items-center gap-3 mb-5">
          <div className={`flex items-center justify-center w-10 h-10 rounded-xl theme-card-icon-bg`}>
            {icon}
          </div>
          <h3 className="text-xl font-islamic font-semibold theme-section-title">{title}</h3>
        </div>
        <ul className="space-y-1">
          {items.map((item) => (
            <li key={item.key}>
              <Link
                to={item.to}
                title={item.name}
                className="group flex items-center gap-2 py-2.5 px-3 -mx-3 rounded-lg theme-list-link transition-all duration-200 min-w-0"
              >
                <span className="font-islamic flex-1 min-w-0 truncate group-hover:translate-x-0.5 transition-transform">
                  {item.name}
                </span>
                {item.count !== undefined && item.count > 0 && (
                  <span className="theme-count-badge flex-shrink-0">
                    {item.count}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
        {footerLink && (
          <div className="mt-5 pt-4 border-t theme-card-divider">
            <Link
              to={footerLink.to}
              className="theme-chip inline-flex items-center gap-1.5 text-sm font-medium px-4 py-2 rounded-full transition-colors"
            >
              {footerLink.label}
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <section className="py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-islamic font-bold theme-section-title mb-3">Keşfedin</h2>
          <p className="text-gray-600 max-w-2xl mx-auto">
            Hadis kaynakları, nakledenler ve konular üzerinden içeriğe hızlıca ulaşın.
          </p>
          <div className="flex items-center justify-center gap-3 mt-4">
            <span className="h-px w-12 bg-gradient-to-r from-transparent to-amber-400/80" />
            <span className="text-amber-500/90 text-sm select-none" aria-hidden="true">
              ۞
            </span>
            <span className="h-px w-12 bg-gradient-to-l from-transparent to-amber-400/80" />
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {renderList(
            'Kaynaklar',
            <BookOpen className="w-5 h-5 theme-card-icon" />,
            collections.map((c) => ({
              key: c.id,
              name: c.name,
              to: `/kaynaklar/${c.slug}`,
              count: c.hadith_count,
            })),
            { to: '/kaynaklar', label: 'Tüm kaynaklar' }
          )}

          {renderList(
            'Nakledenler',
            <Users className="w-5 h-5 theme-card-icon" />,
            narrators.map((n) => ({
              key: n.id,
              name: `${n.name} (r.a.)`,
              to: `/nakledenler/${n.slug}`,
              count: n.hadith_count,
            })),
            { to: '/nakledenler', label: 'Tüm nakledenler' }
          )}

          {renderList(
            'Konular',
            <Tags className="w-5 h-5 theme-card-icon" />,
            categories.map((cat) => ({
              key: cat.id,
              name: cat.name,
              to: categoryPath(cat.slug),
              count: cat.hadith_count,
            })),
            { to: '/kategoriler', label: 'Tüm konular' }
          )}
        </div>
      </div>
    </section>
  );
}
