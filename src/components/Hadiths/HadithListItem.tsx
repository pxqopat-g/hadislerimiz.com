import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Quote, ChevronDown, Loader2, ArrowRight } from 'lucide-react';
import { HadithInlineActions } from '../Hadith/HadithInlineActions';
import { HadithCardShell } from '../Hadith/HadithCardShell';
import { HadithMetaFooter } from '../Hadith/HadithMetaFooter';
import type { HadithWithNarrator } from '../../types/api';
import type { HadithTagSlugs } from '../../services/hadith/hadithTagLinks';
import { getHadithById } from '../../services/hadith/categoryHadiths';
import { isHadithPreviewTruncated, hadithPreviewClampClass } from '../../utils/hadithTextUtils';
import { hadithPath } from '../../utils/hadithUrl';
import { categoryPath } from '../../services/categoryService';

interface HadithListItemProps {
  hadith: HadithWithNarrator;
  slugs?: HadithTagSlugs;
}

const TEXT_CLASS = 'block text-xl text-gray-800 font-islamic leading-relaxed hover:text-amber-800 transition-colors';

export function HadithListItem({ hadith, slugs = {} }: HadithListItemProps) {
  const truncated = isHadithPreviewTruncated(hadith);
  const [expanded, setExpanded] = useState(false);
  const [full, setFull] = useState<HadithWithNarrator | null>(null);
  const [loading, setLoading] = useState(false);

  const categoryHref = hadith.category_slug
    ? categoryPath(hadith.category_slug)
    : hadith.category_id != null
      ? categoryPath(String(hadith.category_id))
      : null;

  const handleToggle = async () => {
    const next = !expanded;
    setExpanded(next);
    if (next && !full && !loading) {
      setLoading(true);
      try {
        const result = await getHadithById(hadith.id);
        if (result) setFull(result.hadith);
      } finally {
        setLoading(false);
      }
    }
  };

  const showFullText = expanded && !!full;
  const display = showFullText ? full : hadith;

  return (
    <HadithCardShell
      hadithId={hadith.id}
      className="bg-white rounded-xl shadow-lg p-6 md:p-8"
    >
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 min-w-0">
          <Quote className="flex-shrink-0 w-5 h-5 text-amber-500" />
          {hadith.category_name && categoryHref && (
            <Link
              to={categoryHref}
              className="inline-flex items-center rounded-full bg-amber-100 text-amber-800 px-3 py-1 text-xs font-semibold hover:bg-amber-200 transition-colors truncate max-w-[60vw] sm:max-w-xs"
            >
              {hadith.category_name}
            </Link>
          )}
        </div>
        <HadithInlineActions hadithId={hadith.id} excerpt={hadith.content} slug={hadith.slug} />
      </div>

      <Link
        to={hadithPath(hadith)}
        className={showFullText ? `${TEXT_CLASS} whitespace-pre-line` : `${TEXT_CLASS} ${hadithPreviewClampClass(3)}`}
      >
        {display.content}
      </Link>

      {truncated && (
        <button
          type="button"
          onClick={handleToggle}
          aria-expanded={expanded}
          className="inline-flex items-center gap-1 mt-2 text-sm font-medium text-amber-600 hover:text-amber-700"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <ChevronDown className={`w-4 h-4 transition-transform ${expanded ? 'rotate-180' : ''}`} />
          )}
          {expanded ? 'Gizle' : 'Detayları gör'}
        </button>
      )}

      {expanded && full?.explanation && (
        <div className="theme-hadith-divider border-t pt-4 mt-4">
          <p className="text-sm font-medium text-gray-500 uppercase tracking-wide mb-2">
            Açıklama
          </p>
          <div className="text-gray-700 leading-relaxed space-y-3">
            {full.explanation.split(/\n{2,}/).map((para, i) => (
              <p key={i}>{para.trim()}</p>
            ))}
          </div>
        </div>
      )}

      <div className="theme-hadith-divider border-t pt-4 mt-4">
        <HadithMetaFooter hadith={display} slugs={slugs} showCategory={false} />
      </div>

      {expanded && (
        <Link
          to={hadithPath(hadith)}
          className="inline-flex items-center gap-1 mt-4 text-sm font-medium text-amber-600 hover:text-amber-700"
        >
          Detay sayfası
          <ArrowRight className="w-4 h-4" />
        </Link>
      )}
    </HadithCardShell>
  );
}
