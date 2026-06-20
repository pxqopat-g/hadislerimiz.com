import React, { useId, useRef, useState } from 'react';
import { Eye, FileCode, FileUp, Pencil, Columns2 } from 'lucide-react';
import { BlogContent } from '../Blog/BlogContent';
import { BlogMarkdownGuide } from './BlogMarkdownGuide';
import { extractArticleHtml } from '../../utils/blogContentUtils';

type EditorView = 'edit' | 'preview' | 'split';

interface BlogMarkdownEditorProps {
  value: string;
  onChange: (value: string) => void;
}

const viewOptions: { id: EditorView; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'edit', label: 'Düzenle', icon: Pencil },
  { id: 'preview', label: 'Önizleme', icon: Eye },
  { id: 'split', label: 'Yan yana', icon: Columns2 },
];

export function BlogMarkdownEditor({ value, onChange }: BlogMarkdownEditorProps) {
  const [view, setView] = useState<EditorView>('split');
  const fileInputId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleHtmlImport = async (file: File) => {
    const text = await file.text();
    const articleHtml = extractArticleHtml(text);
    if (!articleHtml.trim()) {
      window.alert('Dosyadan içerik okunamadı.');
      return;
    }
    onChange(articleHtml);
    setView('preview');
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-lg border border-gray-200 p-0.5 bg-gray-50">
          {viewOptions.map((option) => {
            const Icon = option.icon;
            const active = view === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => setView(option.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm transition-colors ${
                  active ? 'bg-white text-amber-800 shadow-sm' : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
                {option.label}
              </button>
            );
          })}
        </div>

        <label
          htmlFor={fileInputId}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm border border-gray-200 text-gray-700 hover:bg-gray-50 cursor-pointer"
        >
          <FileUp className="w-4 h-4" aria-hidden="true" />
          HTML dosyasından içe aktar
        </label>
        <input
          ref={fileInputRef}
          id={fileInputId}
          type="file"
          accept=".html,.htm,text/html"
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              void handleHtmlImport(file);
            }
            e.target.value = '';
          }}
        />
      </div>

      <p className="text-xs text-gray-500 flex items-start gap-1.5">
        <FileCode className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" aria-hidden="true" />
        Markdown (.md) veya HTML yapıştırabilirsiniz. HTML dosyası içe aktarırken Quill kullanmayın;
        bu editör içeriği olduğu gibi kaydeder.
      </p>

      <BlogMarkdownGuide />

      <div
        className={
          view === 'split'
            ? 'grid grid-cols-1 lg:grid-cols-2 gap-4 min-h-[420px]'
            : 'min-h-[420px]'
        }
      >
        {(view === 'edit' || view === 'split') && (
          <label className="block h-full">
            <span className="sr-only">İçerik</span>
            <textarea
              value={value}
              onChange={(e) => onChange(e.target.value)}
              rows={view === 'split' ? 24 : 20}
              className="w-full h-full min-h-[420px] rounded-lg border border-gray-200 px-3 py-2 text-sm font-mono leading-relaxed resize-y"
              placeholder="Markdown veya HTML içeriğinizi buraya yazın…"
              spellCheck={false}
            />
          </label>
        )}

        {(view === 'preview' || view === 'split') && (
          <div
            className={`rounded-lg border border-amber-100 bg-amber-50/30 overflow-auto ${
              view === 'split' ? 'min-h-[420px] max-h-[720px]' : 'min-h-[420px]'
            }`}
          >
            <div className="sticky top-0 z-10 px-3 py-2 border-b border-amber-100 bg-amber-50/90 text-xs font-medium text-amber-800">
              Önizleme
            </div>
            <div className="p-4">
              {value.trim() ? (
                <BlogContent content={value} />
              ) : (
                <p className="text-sm text-gray-500">Önizleme için içerik girin.</p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
