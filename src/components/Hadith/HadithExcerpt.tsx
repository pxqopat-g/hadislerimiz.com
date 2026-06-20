import React from 'react';
import { Link } from 'react-router-dom';
import type { HadithWithNarrator } from '../../types/api';
import { hadithPreviewClampClass, isHadithPreviewTruncated } from '../../utils/hadithTextUtils';
import { hadithPath } from '../../utils/hadithUrl';

interface HadithExcerptProps {
  hadith: HadithWithNarrator;
  className?: string;
  textClassName?: string;
  lineClamp?: 2 | 3;
}

export function HadithExcerpt({
  hadith,
  className = 'mb-4',
  textClassName = 'text-xl text-gray-800 font-islamic leading-relaxed',
  lineClamp = 3,
}: HadithExcerptProps) {
  const showReadMore = isHadithPreviewTruncated(hadith);

  return (
    <div className={className}>
      <Link
        to={hadithPath(hadith)}
        className={`block hover:text-amber-800 transition-colors ${textClassName} ${hadithPreviewClampClass(lineClamp)}`}
      >
        {hadith.content}
      </Link>
      {showReadMore && (
        <Link
          to={hadithPath(hadith)}
          className="inline-flex items-center gap-1 mt-2 text-sm font-medium text-amber-600 hover:text-amber-700 hover:underline"
        >
          Devamını oku →
        </Link>
      )}
    </div>
  );
}
