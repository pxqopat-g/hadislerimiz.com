import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export interface LightboxImage {
  src: string;
  alt: string;
}

interface ImageLightboxProps {
  image: LightboxImage | null;
  onClose: () => void;
}

export function ImageLightbox({ image, onClose }: ImageLightboxProps) {
  useEffect(() => {
    if (!image) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);

    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKey);
    };
  }, [image, onClose]);

  if (!image) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={image.alt}
    >
      <button
        type="button"
        onClick={onClose}
        className="absolute top-4 right-4 p-2 rounded-full bg-white/90 text-gray-800 hover:bg-white shadow-lg transition-colors z-10"
        aria-label="Kapat"
      >
        <X className="w-5 h-5" />
      </button>
      <img
        src={image.src}
        alt={image.alt}
        className="max-w-full max-h-[90vh] rounded-lg shadow-2xl object-contain"
        onClick={(e) => e.stopPropagation()}
      />
    </div>
  );
}

interface FaqImagePreviewProps {
  src: string;
  alt: string;
  onOpen: () => void;
  className?: string;
}

export function FaqImagePreview({ src, alt, onOpen, className = '' }: FaqImagePreviewProps) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className={`mt-4 md:mt-0 block w-full text-left group ${className}`}
      aria-label={`${alt} — büyütmek için tıklayın`}
    >
      <img
        src={src}
        alt={alt}
        className="w-full rounded-lg border border-amber-100 shadow-sm transition-transform duration-200 group-hover:scale-[1.02] cursor-zoom-in"
        loading="lazy"
      />
      <span className="mt-1.5 block text-xs text-stone-500 text-center group-hover:text-amber-700 transition-colors">
        Büyütmek için tıklayın
      </span>
    </button>
  );
}
