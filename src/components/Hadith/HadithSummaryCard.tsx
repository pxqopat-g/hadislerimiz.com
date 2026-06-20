import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { HadithWithNarrator } from '../../types/api';
import { truncateText } from '../../utils/hadithTextUtils';
import { getTagSlugsForHadiths, type HadithTagSlugs } from '../../services/hadith/hadithTagLinks';
import { categoryPath } from '../../services/categoryService';
import { HadithInlineActions } from './HadithInlineActions';
import { HadithExcerpt } from './HadithExcerpt';
import { HadithMetaFooter } from './HadithMetaFooter';

interface HadithSummaryCardProps {
  hadith: HadithWithNarrator;
  meta?: React.ReactNode;
  variant?: 'default' | 'compact';
}

export function HadithSummaryCard({ hadith, meta, variant = 'default' }: HadithSummaryCardProps) {
  const [slugs, setSlugs] = useState<HadithTagSlugs>({});
  const isCompact = variant === 'compact';
  const topicLabel = hadith.category_name
    ? truncateText(hadith.category_name, 48)
    : null;

  useEffect(() => {
    if (hadith.narrator_slug) {
      setSlugs({ narratorSlug: hadith.narrator_slug });
      return;
    }
    getTagSlugsForHadiths([hadith.id]).then((map) => {
      setSlugs(map.get(hadith.id) || {});
    });
  }, [hadith.id, hadith.narrator_slug]);

  const mergedSlugs: HadithTagSlugs = {
    ...slugs,
    narratorSlug: slugs.narratorSlug ?? hadith.narrator_slug ?? undefined,
  };

  return (
    <li className="theme-hadith-summary-card p-6">
      <div className="flex items-start justify-between gap-3 mb-2">
        {isCompact && topicLabel && (hadith.category_slug || hadith.category_id) ? (
          <Link
            to={hadith.category_slug ? categoryPath(hadith.category_slug) : categoryPath(String(hadith.category_id))}
            className="text-xs font-medium text-amber-700 hover:text-amber-800 hover:underline min-w-0 truncate"
            title={hadith.category_name ?? undefined}
          >
            {topicLabel}
          </Link>
        ) : (
          <span className="flex-1" />
        )}
        <HadithInlineActions hadithId={hadith.id} excerpt={hadith.content} slug={hadith.slug} />
      </div>
      <HadithExcerpt
        hadith={hadith}
        className="mb-3"
        textClassName={isCompact ? 'text-gray-800 font-islamic leading-relaxed' : 'text-xl text-gray-800 font-islamic leading-relaxed'}
        lineClamp={3}
      />
      <HadithMetaFooter hadith={hadith} slugs={mergedSlugs} />
      {meta}
    </li>
  );
}
