import React from 'react';
import { Link } from 'react-router-dom';
import { Link2, Check, CheckCircle2, Heart, ExternalLink } from 'lucide-react';
import { useHadithActions } from '../../hooks/useHadithActions';
import { ShareMenu } from '../ShareMenu';
import { hadithPathParts } from '../../utils/hadithUrl';

interface HadithInlineActionsProps {
  hadithId: number;
  excerpt?: string;
  slug?: string | null;
  className?: string;
}

const iconBtn =
  'p-1.5 rounded-md text-gray-500 hover:text-amber-700 hover:bg-amber-50 transition-colors disabled:opacity-50';

export function HadithInlineActions({ hadithId, excerpt, slug, className = '' }: HadithInlineActionsProps) {
  const { user, favorite, read, favLoading, readLoading, copied, copyLink, toggleRead, toggleFavorite } =
    useHadithActions(hadithId);

  return (
    <div className={`flex items-center gap-0.5 ${className}`}>
      <ShareMenu hadithId={hadithId} excerpt={excerpt} variant="icon" />
      <button
        type="button"
        onClick={copyLink}
        className={iconBtn}
        title={copied ? 'Kopyalandı' : 'Bağlantıyı kopyala'}
        aria-label="Bağlantıyı kopyala"
      >
        {copied ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Link2 className="w-3.5 h-3.5" />}
      </button>
      <button
        type="button"
        onClick={toggleRead}
        disabled={readLoading}
        className={iconBtn}
        title={read ? 'Okunmadı işaretle' : 'Okundu işaretle'}
        aria-label={read ? 'Okunmadı işaretle' : 'Okundu işaretle'}
      >
        <CheckCircle2 className={`w-3.5 h-3.5 ${read ? 'text-green-600' : ''}`} />
      </button>
      <button
        type="button"
        onClick={toggleFavorite}
        disabled={favLoading}
        className={iconBtn}
        title={favorite ? 'Favoriden kaldır' : 'Favoriye ekle'}
        aria-label="Favori"
      >
        <Heart className={`w-3.5 h-3.5 ${favorite ? 'fill-red-500 text-red-500' : ''}`} />
      </button>
      <Link
        to={hadithPathParts(hadithId, slug)}
        className={iconBtn}
        title="Detay sayfası"
        aria-label="Hadis detayı"
      >
        <ExternalLink className="w-3.5 h-3.5" />
      </Link>
    </div>
  );
}
