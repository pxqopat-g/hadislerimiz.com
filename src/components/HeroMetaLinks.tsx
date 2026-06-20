import React from 'react';
import { Link } from 'react-router-dom';
import type { HadithCitation } from '../../types/citation';
import { quranSurahPath } from '../utils/surahSlugs';

interface HeroMetaLinksProps {
  author: string;
  sourceLabel?: string;
  citations?: HadithCitation[];
  sourceRaw?: string;
  hadithId?: number;
  /** Verse hero */
  surahName?: string;
  surahId?: number;
  surahSlug?: string;
  verseNumber?: number;
}

function HeroCitationLinks({
  citations,
  sourceRaw,
  hadithId,
}: {
  citations: HadithCitation[];
  sourceRaw?: string;
  hadithId?: number;
}) {
  const display = citations.filter((c) => c.collection_name);
  const linkClass =
    'text-amber-100/70 text-sm tracking-widest uppercase hover:underline transition-colors';

  if (display.length === 0) {
    return sourceRaw ? <span className={linkClass}>{sourceRaw}</span> : null;
  }

  return (
    <span className="inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
      {display.map((citation, index) => (
        <React.Fragment key={citation.id}>
          {index > 0 && <span className="text-amber-200/40">|</span>}
          <Link to={`/kaynaklar/${citation.collection_slug}`} className={linkClass}>
            {citation.collection_name}
          </Link>
          {citation.book_name && citation.book_slug && (
            <>
              <span className="text-amber-200/40">·</span>
              <Link to={`/kaynaklar/kitap/${citation.book_slug}`} className={linkClass}>
                {citation.book_name}
              </Link>
            </>
          )}
          {citation.hadith_number && hadithId && (
            <Link to={`/hadisler/${hadithId}`} className={linkClass}>
              ({citation.hadith_number})
            </Link>
          )}
        </React.Fragment>
      ))}
    </span>
  );
}

export function HeroMetaLinks({
  author,
  sourceLabel,
  citations,
  sourceRaw,
  hadithId,
  surahName,
  surahId,
  surahSlug,
  verseNumber,
}: HeroMetaLinksProps) {
  const authorClass =
    'text-amber-200 text-lg md:text-xl font-semibold tracking-wide drop-shadow-[0_1px_10px_rgba(251,191,36,0.3)]';

  if (surahName && surahId && verseNumber) {
    const slug = surahSlug ?? undefined;
    const path = slug
      ? `/kuran/${slug}/${verseNumber}`
      : quranSurahPath(surahId, verseNumber);

    return (
      <p className="text-center">
        <Link to={path} className={`${authorClass} inline-block hover:underline transition-colors`}>
          {surahName} — {verseNumber}. Ayet
        </Link>
      </p>
    );
  }

  return (
    <>
      <p className={authorClass}>{author}</p>
      {(citations?.length || sourceRaw || sourceLabel) && (
        <div className="mt-1">
          {citations && citations.length > 0 ? (
            <HeroCitationLinks citations={citations} sourceRaw={sourceRaw} hadithId={hadithId} />
          ) : (
            <span className="text-amber-100/70 text-sm tracking-widest uppercase">
              {sourceLabel || sourceRaw}
            </span>
          )}
        </div>
      )}
    </>
  );
}
