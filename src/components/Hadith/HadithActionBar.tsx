import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Link2, MessageSquare, CheckCircle2, Heart, Check } from 'lucide-react';
import { siteConfig } from '../../constants/siteConfig';
import { ShareMenu } from '../ShareMenu';

interface HadithActionBarProps {
  hadithId: number;
  excerpt?: string;
  isFavorite: boolean;
  isRead: boolean;
  isLoggedIn: boolean;
  favLoading?: boolean;
  onToggleFavorite: () => void;
  onToggleRead: () => void;
  readLoading?: boolean;
}

export function HadithActionBar({
  hadithId,
  excerpt,
  isFavorite,
  isRead,
  isLoggedIn,
  favLoading,
  readLoading,
  onToggleFavorite,
  onToggleRead,
}: HadithActionBarProps) {
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const url = `${siteConfig.siteUrl}/hadisler/${hadithId}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* noop */
    }
  };

  const handleComment = () => {
    if (!isLoggedIn) {
      navigate('/giris');
      return;
    }
    document.getElementById('hadis-yorumlar')?.scrollIntoView({ behavior: 'smooth' });
  };

  const btnBase =
    'inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors';

  return (
    <div className="flex flex-wrap gap-2 mb-6">
      <ShareMenu hadithId={hadithId} excerpt={excerpt} variant="button" />

      <button
        type="button"
        onClick={handleCopy}
        className={`${btnBase} bg-white border border-amber-200 text-gray-700 hover:bg-amber-50`}
      >
        {copied ? (
          <>
            <Check className="w-4 h-4 text-green-600" />
            Kopyalandı
          </>
        ) : (
          <>
            <Link2 className="w-4 h-4 text-amber-600" />
            Bağlantıyı Kopyala
          </>
        )}
      </button>

      <button
        type="button"
        onClick={handleComment}
        className={`${btnBase} bg-white border border-amber-200 text-gray-700 hover:bg-amber-50`}
      >
        <MessageSquare className="w-4 h-4 text-amber-600" />
        Yorum Yap
      </button>

      {isLoggedIn && (
        <button
          type="button"
          onClick={onToggleRead}
          disabled={readLoading}
          className={`${btnBase} ${
            isRead
              ? 'bg-green-50 border border-green-200 text-green-700 hover:bg-green-100'
              : 'bg-white border border-amber-200 text-gray-700 hover:bg-amber-50'
          }`}
        >
          <CheckCircle2 className={`w-4 h-4 ${isRead ? 'text-green-600' : 'text-amber-600'}`} />
          {isRead ? 'Okunmadı İşaretle' : 'Okundu İşaretle'}
        </button>
      )}

      {isLoggedIn && (
        <button
          type="button"
          onClick={onToggleFavorite}
          disabled={favLoading}
          className={`${btnBase} ${
            isFavorite
              ? 'bg-red-50 border border-red-200 text-red-600'
              : 'bg-white border border-amber-200 text-gray-700 hover:bg-amber-50'
          }`}
        >
          <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
          Favori
        </button>
      )}
    </div>
  );
}
