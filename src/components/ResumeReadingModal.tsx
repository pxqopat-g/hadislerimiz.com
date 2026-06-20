import React, { useEffect, useState } from 'react';
import { BookOpen } from 'lucide-react';
import type { HadithResume } from '../services/readingResumeService';

interface ResumeReadingModalProps {
  resume: HadithResume;
  onContinue: () => void;
  onDismiss: (permanentlyDisable: boolean) => void;
}

export function ResumeReadingModal({ resume, onContinue, onDismiss }: ResumeReadingModalProps) {
  const [permanentlyDisable, setPermanentlyDisable] = useState(false);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDismiss(permanentlyDisable);
    };
    document.addEventListener('keydown', onKey);

    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKey);
    };
  }, [onDismiss, permanentlyDisable]);

  const title =
    resume.kind === 'detail'
      ? 'Son okuduğunuz hadise devam etmek ister misiniz?'
      : 'Hadisler listesinde kaldığınız yere dönmek ister misiniz?';

  const subtitle =
    resume.kind === 'detail'
      ? resume.hadithLabel
      : `${resume.listTitle ?? 'Hadisler'}${resume.page && resume.page > 1 ? ` — Sayfa ${resume.page}` : ''}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="resume-reading-title"
      onClick={() => onDismiss(permanentlyDisable)}
    >
      <div
        className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 md:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3 mb-4">
          <div className="flex-shrink-0 w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center">
            <BookOpen className="w-5 h-5 text-amber-700" />
          </div>
          <div className="min-w-0">
            <h2
              id="resume-reading-title"
              className="text-lg font-islamic font-semibold text-gray-900 leading-snug"
            >
              {title}
            </h2>
            {subtitle && (
              <p className="text-sm text-gray-600 mt-2 line-clamp-3">{subtitle}</p>
            )}
          </div>
        </div>

        <label className="flex items-start gap-2 mb-6 cursor-pointer text-sm text-gray-600">
          <input
            type="checkbox"
            checked={permanentlyDisable}
            onChange={(e) => setPermanentlyDisable(e.target.checked)}
            className="theme-checkbox mt-0.5"
          />
          <span>Bu uyarıyı bir daha gösterme</span>
        </label>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
          <button
            type="button"
            onClick={() => onDismiss(permanentlyDisable)}
            className="px-4 py-2.5 rounded-lg text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 transition-colors"
          >
            Hayır, teşekkürler
          </button>
          <button
            type="button"
            onClick={onContinue}
            className="px-4 py-2.5 rounded-lg text-sm font-medium text-white bg-amber-600 hover:bg-amber-700 transition-colors"
          >
            Devam et
          </button>
        </div>
      </div>
    </div>
  );
}
