import React from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Library, User } from 'lucide-react';
import type { HadithTag } from '../../types/tag';

interface TagBadgeProps {
  tag: HadithTag;
  size?: 'sm' | 'md';
}

function hrefForTag(tag: HadithTag): string {
  if (tag.type === 'collection') return `/kaynaklar/${tag.slug}`;
  if (tag.type === 'book') return `/kaynaklar/kitap/${tag.slug}`;
  return `/nakledenler/${tag.slug}`;
}

export function TagBadge({ tag, size = 'sm' }: TagBadgeProps) {
  const isNarrator = tag.type === 'narrator';
  const isCollection = tag.type === 'collection';

  const Icon = isNarrator ? User : isCollection ? Library : BookOpen;

  const base =
    'inline-flex items-center gap-1.5 rounded-full border transition-all duration-150';
  const sizing = size === 'sm' ? 'text-xs px-2.5 py-1' : 'text-sm px-3 py-1.5';

  const tone = isNarrator
    ? 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100 hover:text-stone-900'
    : isCollection
    ? 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
    : 'bg-white text-amber-700 border-amber-200 hover:bg-amber-50';

  return (
    <Link to={hrefForTag(tag)} className={`${base} ${sizing} ${tone}`}>
      <Icon className="w-3.5 h-3.5 flex-shrink-0" />
      <span className="truncate max-w-[14rem]">{tag.name}</span>
    </Link>
  );
}
