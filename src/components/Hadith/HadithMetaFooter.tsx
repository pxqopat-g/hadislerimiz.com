import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import type { HadithWithNarrator } from '../../types/api';
import { formatNarrator } from '../../utils/narratorUtils';
import type { HadithTagSlugs } from '../../services/hadith/hadithTagLinks';
import { categoryPath } from '../../services/categoryService';
import { HadithCitationList } from './HadithCitationList';
import { NarratorIcon, SourceIcon } from './MetaIcons';

function MetaSeparator() {
  return (
    <svg
      className="w-1 h-1 text-amber-300 flex-shrink-0"
      viewBox="0 0 4 4"
      aria-hidden="true"
    >
      <circle cx="2" cy="2" r="2" fill="currentColor" />
    </svg>
  );
}

interface HadithMetaFooterProps {
  hadith: HadithWithNarrator;
  slugs?: HadithTagSlugs;
  showCategory?: boolean;
  collapsibleSource?: boolean;
  className?: string;
}

export function HadithMetaFooter({
  hadith,
  slugs = {},
  showCategory = true,
  collapsibleSource = false,
  className = '',
}: HadithMetaFooterProps) {
  const [sourceOpen, setSourceOpen] = useState(false);
  const narratorLabel = formatNarrator(hadith.narrator, hadith.narrator_honorific);
  const linkClass = 'hover:text-amber-800 hover:underline transition-colors';
  const narratorSlug = slugs.narratorSlug ?? hadith.narrator_slug;

  const hasCitations = (hadith.citations?.length ?? 0) > 0;
  const hasSource = hasCitations || !!hadith.source;

  const sourceContent = hasCitations ? (
    <HadithCitationList
      citations={hadith.citations!}
      sourceRaw={hadith.source_raw ?? hadith.source}
      compact
      hadithId={hadith.id}
    />
  ) : (
    <span className="text-gray-600">{hadith.source}</span>
  );

  return (
    <div className={`space-y-2 text-sm ${className}`}>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {narratorSlug ? (
          <Link
            to={`/nakledenler/${narratorSlug}`}
            className={`inline-flex items-center gap-1.5 text-amber-700 font-medium ${linkClass}`}
          >
            <NarratorIcon />
            {narratorLabel}
          </Link>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-amber-700 font-medium">
            <NarratorIcon />
            {narratorLabel}
          </span>
        )}

        {showCategory && hadith.category_name && (hadith.category_slug || hadith.category_id) && (
          <>
            <MetaSeparator />
            <Link
              to={hadith.category_slug ? categoryPath(hadith.category_slug) : categoryPath(String(hadith.category_id))}
              className={`text-gray-600 ${linkClass}`}
            >
              {hadith.category_name}
            </Link>
          </>
        )}
      </div>

      {hasSource && (
        <div>
          {collapsibleSource ? (
            <>
              <button
                type="button"
                onClick={() => setSourceOpen((open) => !open)}
                aria-expanded={sourceOpen}
                className="inline-flex items-center gap-1.5 text-gray-500 text-xs uppercase tracking-wide hover:text-amber-700 transition-colors"
              >
                <SourceIcon />
                Kaynak
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${sourceOpen ? 'rotate-180' : ''}`}
                  aria-hidden="true"
                />
              </button>
              {sourceOpen && <div className="mt-1.5">{sourceContent}</div>}
            </>
          ) : (
            <>
              <span className="inline-flex items-center gap-1.5 text-gray-500 text-xs uppercase tracking-wide mb-1">
                <SourceIcon />
                Kaynak
              </span>
              {sourceContent}
            </>
          )}
        </div>
      )}
    </div>
  );
}
