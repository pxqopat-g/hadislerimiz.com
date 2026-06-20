import React from 'react';
import { Link } from 'react-router-dom';
import type { HadithCitation } from '../../types/citation';
import { BookIcon, SourceIcon } from './MetaIcons';

interface HadithCitationListProps {
  citations: HadithCitation[];
  sourceRaw?: string;
  compact?: boolean;
  className?: string;
  hadithId?: number;
}

function CitationChip({ citation, large = false }: { citation: HadithCitation; large?: boolean }) {
  const hasBook = Boolean(citation.book_name && citation.book_slug);
  const to = hasBook
    ? `/kaynaklar/kitap/${citation.book_slug}`
    : `/kaynaklar/${citation.collection_slug}`;

  const iconClass = large ? 'w-4 h-4' : 'w-3.5 h-3.5';

  return (
    <Link
      to={to}
      className={`theme-citation-chip ${large ? 'theme-citation-chip--lg' : ''}`}
      title={citation.label}
    >
      {hasBook ? <BookIcon className={iconClass} /> : <SourceIcon className={iconClass} />}
      <span className="font-medium">{citation.collection_name}</span>
      {hasBook && (
        <span className="opacity-90">
          {' · '}
          {citation.book_name}
          {citation.bab_numbers ? ` ${citation.bab_numbers}` : ''}
        </span>
      )}
      {!hasBook && citation.bab_numbers && (
        <span className="opacity-90">{` ${citation.bab_numbers}`}</span>
      )}
      {citation.hadith_number && (
        <span className="theme-citation-chip-num">({citation.hadith_number})</span>
      )}
      {citation.volume != null && citation.page_start != null && (
        <span className="theme-citation-chip-num">
          ({citation.volume}, {citation.page_start}
          {citation.page_end != null && citation.page_end !== citation.page_start
            ? `-${citation.page_end}`
            : ''}
          )
        </span>
      )}
      {citation.parse_status !== 'ok' && (
        <span
          className="inline-block w-1.5 h-1.5 rounded-full bg-amber-400 flex-shrink-0"
          title={
            citation.parse_status === 'manual'
              ? 'Kaynak parçası otomatik ayrıştırılamadı'
              : 'Kaynak kısmen ayrıştırıldı'
          }
        />
      )}
    </Link>
  );
}

export function HadithCitationList({
  citations,
  sourceRaw,
  compact = false,
  className = '',
}: HadithCitationListProps) {
  const displayCitations = citations.filter((c) => c.collection_name);
  const raw = sourceRaw?.trim();

  if (displayCitations.length === 0 && !raw) {
    return null;
  }

  if (compact) {
    return (
      <div className={`text-sm text-gray-600 ${className}`}>
        {displayCitations.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            {displayCitations.map((citation) => (
              <CitationChip key={citation.id} citation={citation} />
            ))}
          </div>
        ) : (
          raw && <span>{raw}</span>
        )}
      </div>
    );
  }

  return (
    <div className={className}>
      {displayCitations.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 mb-3">
          {displayCitations.map((citation) => (
            <div key={citation.id} className="flex flex-col">
              <CitationChip citation={citation} large />
              {citation.editorial_note && (
                <p className="text-xs text-gray-500 mt-1 italic">{citation.editorial_note}</p>
              )}
            </div>
          ))}
        </div>
      )}

      {raw && (
        <details className="group">
          <summary className="text-sm theme-citation-link cursor-pointer list-none flex items-center gap-1">
            <span className="group-open:rotate-90 transition-transform inline-block">›</span>
            Tam kaynak metni
          </summary>
          <p className="theme-citation-raw">
            {raw}
          </p>
        </details>
      )}
    </div>
  );
}
