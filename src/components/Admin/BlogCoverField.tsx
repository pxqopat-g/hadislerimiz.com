import React, { useId, useState } from 'react';
import { ImagePlus, Loader2 } from 'lucide-react';
import { uploadBlogCover } from '../../services/blogService';

interface BlogCoverFieldProps {
  slug: string;
  title: string;
  value: string;
  onChange: (url: string) => void;
}

function slugifyPreview(title: string, slug: string): string {
  const base = slug.trim() || title.trim();
  return base
    .toLowerCase()
    .replace(/ş/g, 's')
    .replace(/ı/g, 'i')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function BlogCoverField({ slug, title, value, onChange }: BlogCoverFieldProps) {
  const inputId = useId();
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const effectiveSlug = slugifyPreview(title, slug);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    if (!effectiveSlug) {
      setError('Önce başlık veya slug girin.');
      return;
    }

    setUploading(true);
    setError(null);
    try {
      const { url } = await uploadBlogCover(file, effectiveSlug);
      onChange(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Yükleme başarısız.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-3">
      <span className="text-sm text-gray-600 block">Kapak görseli</span>

      {value && (
        <img
          src={value}
          alt="Kapak önizleme"
          className="w-full max-h-48 object-cover rounded-lg border border-amber-100"
        />
      )}

      <div className="flex flex-wrap items-center gap-2">
        <label
          htmlFor={inputId}
          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium border cursor-pointer transition-colors ${
            uploading
              ? 'border-gray-200 text-gray-400 pointer-events-none'
              : 'border-amber-200 text-amber-800 hover:bg-amber-50'
          }`}
        >
          {uploading ? (
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
          ) : (
            <ImagePlus className="w-4 h-4" aria-hidden="true" />
          )}
          {uploading ? 'WebP\'ye dönüştürülüyor…' : 'Görsel yükle (WebP)'}
        </label>
        <input
          id={inputId}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          disabled={uploading}
          onChange={(e) => {
            void handleFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
        {effectiveSlug && (
          <span className="text-xs text-gray-500">
            Dosya: <code className="text-amber-800">/assets/blog/{effectiveSlug}.webp</code>
          </span>
        )}
      </div>

      <label className="block">
        <span className="text-xs text-gray-500">veya görsel URL</span>
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="/assets/blog/ornek-yazi.webp"
          className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
        />
      </label>

      {error && <p className="text-sm text-red-600">{error}</p>}
      <p className="text-xs text-gray-500">
        JPG/PNG yüklenir; sunucu otomatik WebP&apos;ye çevirir (en fazla 5MB, genişlik 1600px).
      </p>
    </div>
  );
}
