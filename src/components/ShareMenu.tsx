import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Share2 } from 'lucide-react';
import { PlatformIcon } from './SocialLinks';
import type { SocialPlatform } from '../services/siteService';
import {
  SHARE_TARGETS,
  canUseNativeShare,
  copyBlogLink,
  copyHadithLink,
  copyVerseLink,
  getBlogShareUrl,
  getShareUrl,
  getVerseShareUrl,
  nativeBlogShare,
  nativeShare,
  nativeVerseShare,
  type SharePlatform,
} from '../utils/shareUrls';

const sharePlatformIcons: Partial<Record<SharePlatform, SocialPlatform>> = {
  x: 'x',
  facebook: 'facebook',
  whatsapp: 'whatsapp',
  telegram: 'telegram',
};

type ShareMenuProps = {
  excerpt?: string;
  variant?: 'icon' | 'button';
  className?: string;
} & (
  | { hadithId: number; verse?: never; blog?: never }
  | {
      hadithId?: never;
      verse: { surahId: number; verseNumber: number; surahName: string };
      blog?: never;
    }
  | {
      hadithId?: never;
      verse?: never;
      blog: { slug: string; title: string };
    }
);

export function ShareMenu({
  hadithId,
  verse,
  blog,
  excerpt,
  variant = 'icon',
  className = '',
}: ShareMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const copyLink = async (): Promise<boolean> => {
    if (hadithId != null) {
      return copyHadithLink(hadithId);
    }
    if (verse) {
      return copyVerseLink(verse.surahId, verse.verseNumber);
    }
    if (blog) {
      return copyBlogLink(blog.slug);
    }
    return false;
  };

  const platformUrl = (platform: SharePlatform): string | null => {
    if (hadithId != null) {
      return getShareUrl(platform, hadithId, excerpt);
    }
    if (verse) {
      return getVerseShareUrl(
        platform,
        verse.surahId,
        verse.verseNumber,
        verse.surahName,
        excerpt
      );
    }
    if (blog) {
      return getBlogShareUrl(platform, blog.slug, blog.title, excerpt);
    }
    return null;
  };

  const shareNative = async (): Promise<boolean> => {
    if (hadithId != null) {
      return nativeShare(hadithId, excerpt);
    }
    if (verse) {
      return nativeVerseShare(
        verse.surahId,
        verse.verseNumber,
        verse.surahName,
        excerpt
      );
    }
    if (blog) {
      return nativeBlogShare(blog.slug, blog.title, excerpt);
    }
    return false;
  };

  const handleShare = async (platform: SharePlatform) => {
    if (platform === 'copy') {
      const ok = await copyLink();
      if (ok) {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
      setIsOpen(false);
      return;
    }

    const shareUrl = platformUrl(platform);
    if (shareUrl) {
      window.open(shareUrl, '_blank', 'noopener,noreferrer,width=600,height=500');
    }
    setIsOpen(false);
  };

  const handleNativeShare = async () => {
    const ok = await shareNative();
    if (ok) setIsOpen(false);
  };

  const triggerClass =
    variant === 'icon'
      ? 'p-1.5 rounded-md text-gray-500 hover:text-amber-700 hover:bg-amber-50 transition-colors'
      : 'inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium bg-white border border-amber-200 text-gray-700 hover:bg-amber-50 transition-colors';

  return (
    <div className={`relative inline-flex ${className}`} ref={menuRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={triggerClass}
        aria-label="Paylaş"
        aria-expanded={isOpen}
        aria-haspopup="menu"
        title="Paylaş"
      >
        {copied && variant === 'icon' ? (
          <Check className="w-3.5 h-3.5 text-green-600" />
        ) : (
          <>
            <Share2 className={variant === 'icon' ? 'w-3.5 h-3.5' : 'w-4 h-4 text-amber-600'} />
            {variant === 'button' && (copied ? 'Kopyalandı' : 'Paylaş')}
            {variant === 'button' && (
              <ChevronDown
                className={`w-4 h-4 text-amber-600/70 transition-transform ${isOpen ? 'rotate-180' : ''}`}
              />
            )}
          </>
        )}
      </button>

      {isOpen && (
        <div
          className="absolute right-0 top-full mt-1.5 w-52 bg-white rounded-xl border border-amber-100 shadow-lg py-1 z-30"
          role="menu"
        >
          {canUseNativeShare() && (
            <button
              type="button"
              role="menuitem"
              onClick={handleNativeShare}
              className="w-full px-4 py-2.5 text-left text-sm text-gray-700 hover:bg-amber-50 flex items-center gap-2.5 theme-dropdown-divider border-b border-amber-50"
            >
              <Share2 className="w-4 h-4 text-amber-600 flex-shrink-0" />
              Paylaş…
            </button>
          )}
          {SHARE_TARGETS.map(({ id, label }) => {
            const iconPlatform = sharePlatformIcons[id];
            return (
              <button
                key={id}
                type="button"
                role="menuitem"
                onClick={() => handleShare(id)}
                className="w-full px-4 py-2.5 text-left text-sm text-gray-700 hover:bg-amber-50 flex items-center gap-2.5"
              >
                {id === 'copy' ? (
                  copied ? (
                    <Check className="w-4 h-4 text-green-600 flex-shrink-0" />
                  ) : (
                    <Share2 className="w-4 h-4 text-amber-600 flex-shrink-0" />
                  )
                ) : iconPlatform ? (
                  <PlatformIcon platform={iconPlatform} className="w-4 h-4 flex-shrink-0" />
                ) : null}
                {id === 'copy' && copied ? 'Kopyalandı' : label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
