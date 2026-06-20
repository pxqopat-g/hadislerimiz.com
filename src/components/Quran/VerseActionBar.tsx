import React, { useState } from 'react';
import { BookMarked, Check, Heart, Link2 } from 'lucide-react';
import { ShareMenu } from '../ShareMenu';
import { copyVerseLink } from '../../utils/shareUrls';

interface VerseActionBarProps {
  isFavorite: boolean;
  isRead: boolean;
  isMemorized: boolean;
  loading?: boolean;
  onToggleFavorite?: () => void;
  onToggleRead?: () => void;
  onToggleMemorized?: () => void;
  compact?: boolean;
  share?: {
    surahId: number;
    verseNumber: number;
    surahName: string;
    excerpt?: string;
  };
}

export function VerseActionBar({
  isFavorite,
  isRead,
  isMemorized,
  loading,
  onToggleFavorite,
  onToggleRead,
  onToggleMemorized,
  compact = false,
  share,
}: VerseActionBarProps) {
  const [copied, setCopied] = useState(false);

  const btn = compact
    ? 'inline-flex items-center justify-center p-1.5 rounded-md text-sm transition-colors disabled:opacity-50'
    : 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors disabled:opacity-50';

  const iconBtn = 'p-1.5 rounded-md text-stone-500 hover:bg-stone-200/60 hover:text-stone-700 transition-colors';

  const handleCopyLink = async () => {
    if (!share) return;
    const ok = await copyVerseLink(share.surahId, share.verseNumber);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const showUserActions = onToggleFavorite && onToggleRead && onToggleMemorized;

  return (
    <div className="flex items-center gap-1 flex-wrap justify-end" dir="ltr">
      {share && (
        <>
          <ShareMenu
            verse={{
              surahId: share.surahId,
              verseNumber: share.verseNumber,
              surahName: share.surahName,
            }}
            excerpt={share.excerpt}
            variant="icon"
          />
          <button
            type="button"
            onClick={handleCopyLink}
            className={iconBtn}
            title={copied ? 'Kopyalandı' : 'Bağlantıyı kopyala'}
            aria-label="Bağlantıyı kopyala"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-green-600" />
            ) : (
              <Link2 className="w-3.5 h-3.5" />
            )}
          </button>
        </>
      )}

      {showUserActions && (
        <>
          <button
            type="button"
            disabled={loading}
            onClick={(e) => {
              e.stopPropagation();
              onToggleRead();
            }}
            title={isRead ? 'Okunmadı işaretle' : 'Okundu işaretle'}
            aria-label={isRead ? 'Okunmadı işaretle' : 'Okundu işaretle'}
            className={`${btn} ${
              isRead
                ? compact
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-emerald-50 border-emerald-300 text-emerald-800'
                : compact
                  ? 'text-stone-500 hover:bg-stone-200/60 hover:text-stone-700'
                  : 'bg-white/80 border-amber-200/60 text-gray-600 hover:bg-amber-50/50'
            }`}
          >
            <Check className="w-4 h-4" />
            {!compact && 'Okundu'}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={(e) => {
              e.stopPropagation();
              onToggleMemorized();
            }}
            title={isMemorized ? 'Ezberden çıkar' : 'Ezberlendi işaretle'}
            aria-label={isMemorized ? 'Ezberden çıkar' : 'Ezberlendi işaretle'}
            className={`${btn} ${
              isMemorized
                ? compact
                  ? 'bg-amber-200/80 text-amber-900'
                  : 'bg-amber-50 border-amber-300 text-amber-900'
                : compact
                  ? 'text-stone-500 hover:bg-stone-200/60 hover:text-stone-700'
                  : 'bg-white/80 border-amber-200/60 text-gray-600 hover:bg-amber-50/50'
            }`}
          >
            <BookMarked className="w-4 h-4" />
            {!compact && 'Ezberlendi'}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite();
            }}
            title={isFavorite ? 'Favoriden kaldır' : 'Favoriye ekle'}
            aria-label="Favori"
            className={`${btn} ${
              isFavorite
                ? compact
                  ? 'bg-red-100 text-red-600'
                  : 'bg-red-50 border-red-200 text-red-600'
                : compact
                  ? 'text-stone-500 hover:bg-stone-200/60 hover:text-stone-700'
                  : 'bg-white/80 border-amber-200/60 text-gray-500 hover:bg-amber-50/50'
            }`}
          >
            <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
          </button>
        </>
      )}
    </div>
  );
}
