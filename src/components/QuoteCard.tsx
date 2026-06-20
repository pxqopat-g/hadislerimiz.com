import React from 'react';
import { Quote, ArrowRight } from 'lucide-react';
import { HadithInlineActions } from './Hadith/HadithInlineActions';
import { HadithCardShell } from './Hadith/HadithCardShell';
import { HadithMetaFooter } from './Hadith/HadithMetaFooter';
import { Link } from 'react-router-dom';
import type { HadithWithNarrator } from '../types/api';
import type { HadithTagSlugs } from '../services/hadith/hadithTagLinks';
import { hadithPreviewClampClass, isHadithPreviewTruncated } from '../utils/hadithTextUtils';
import { hadithPath } from '../utils/hadithUrl';

interface QuoteCardProps {
  hadith: HadithWithNarrator;
  slugs?: HadithTagSlugs;
  showReadMore?: boolean;
  collapsibleSource?: boolean;
}

export function QuoteCard({
  hadith,
  slugs = {},
  showReadMore = true,
  collapsibleSource = false,
}: QuoteCardProps) {
  const isTextTruncated = isHadithPreviewTruncated(hadith);
  const mergedSlugs: HadithTagSlugs = {
    ...slugs,
    narratorSlug: slugs.narratorSlug ?? hadith.narrator_slug ?? undefined,
  };

  return (
    <HadithCardShell
      hadithId={hadith.id}
      className="bg-white rounded-xl shadow-lg p-8 relative flex flex-col"
    >
      <Quote className="text-amber-500 w-8 h-8 absolute -top-4 left-8" />
      <div className="absolute top-3 right-3">
        <HadithInlineActions hadithId={hadith.id} excerpt={hadith.content} slug={hadith.slug} />
      </div>
      <blockquote className="mt-4 flex flex-col flex-1">
        <Link
          to={hadithPath(hadith)}
          className={`text-xl text-gray-800 font-serif italic leading-relaxed flex-1 hover:text-amber-800 transition-colors ${hadithPreviewClampClass(3)}`}
        >
          &ldquo;{hadith.content}&rdquo;
        </Link>
        {isTextTruncated && showReadMore && (
          <Link
            to={hadithPath(hadith)}
            className="inline-flex items-center gap-1 mt-2 text-amber-600 hover:text-amber-700 text-base font-medium font-sans"
          >
            Devamını Oku
            <ArrowRight className="w-4 h-4" />
          </Link>
        )}
        <footer className="mt-4 theme-hadith-divider border-t pt-3">
          <HadithMetaFooter
            hadith={hadith}
            slugs={mergedSlugs}
            showCategory={false}
            collapsibleSource={collapsibleSource}
          />
        </footer>
      </blockquote>
    </HadithCardShell>
  );
}
