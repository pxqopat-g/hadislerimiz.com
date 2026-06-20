import React, { useEffect, useMemo, useState } from 'react';
import { HadithListItem } from './HadithListItem';
import { HadithStatusProvider } from '../../contexts/HadithStatusContext';
import type { HadithWithNarrator } from '../../types/api';
import {
  getTagSlugsForHadiths,
  type HadithTagSlugs,
} from '../../services/hadith/hadithTagLinks';

interface HadithListProps {
  hadiths: HadithWithNarrator[];
}

export function HadithList({ hadiths }: HadithListProps) {
  const [tagMap, setTagMap] = useState<Map<number, HadithTagSlugs>>(new Map());

  const ids = useMemo(() => hadiths.map((h) => h.id), [hadiths]);

  useEffect(() => {
    let active = true;
    getTagSlugsForHadiths(ids).then((map) => {
      if (active) setTagMap(map);
    });
    return () => {
      active = false;
    };
  }, [ids.join(',')]);

  return (
    <HadithStatusProvider hadithIds={ids}>
      <div className="space-y-6">
        {hadiths.map((hadith) => {
          const slugs: HadithTagSlugs = {
            narratorSlug: hadith.narrator_slug ?? tagMap.get(hadith.id)?.narratorSlug,
          };
          return <HadithListItem key={hadith.id} hadith={hadith} slugs={slugs} />;
        })}
      </div>
    </HadithStatusProvider>
  );
}
