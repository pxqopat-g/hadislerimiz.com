import React from 'react';
import { Loader2, Sparkles } from 'lucide-react';
import type { HadithFormData } from '../../types/admin';
import { generateHadithExplanation } from '../../services/adminService';

interface HadithFormProps {
  initialData?: HadithFormData;
  onSubmit: (data: HadithFormData) => void;
  isLoading?: boolean;
}

export function HadithForm({ initialData, onSubmit, isLoading }: HadithFormProps) {
  const [formData, setFormData] = React.useState<HadithFormData>(
    initialData || {
      content: '',
      narrator: '',
      source: '',
      explanation: '',
    }
  );
  const [aiLoading, setAiLoading] = React.useState(false);
  const [aiError, setAiError] = React.useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleGenerateExplanation = async () => {
    if (!formData.content.trim()) {
      setAiError('Önce hadis metnini girin.');
      return;
    }
    setAiLoading(true);
    setAiError(null);
    try {
      const { explanation } = await generateHadithExplanation({
        content: formData.content,
        narrator: formData.narrator,
        source: formData.source,
      });
      setFormData((prev) => ({ ...prev, explanation }));
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Açıklama üretilemedi.');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="content" className="block text-sm font-medium text-gray-700">
          Hadis Metni
        </label>
        <textarea
          id="content"
          name="content"
          value={formData.content}
          onChange={handleChange}
          required
          rows={4}
          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-amber-500 focus:ring-amber-500"
        />
      </div>

      <div>
        <label htmlFor="narrator" className="block text-sm font-medium text-gray-700">
          Ravi
        </label>
        <input
          type="text"
          id="narrator"
          name="narrator"
          value={formData.narrator}
          onChange={handleChange}
          required
          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-amber-500 focus:ring-amber-500"
        />
      </div>

      <div>
        <label htmlFor="source" className="block text-sm font-medium text-gray-700">
          Kaynak
        </label>
        <input
          type="text"
          id="source"
          name="source"
          value={formData.source}
          onChange={handleChange}
          required
          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-amber-500 focus:ring-amber-500"
        />
      </div>

      <div>
        <div className="flex items-center justify-between">
          <label htmlFor="explanation" className="block text-sm font-medium text-gray-700">
            Açıklama (şerh)
          </label>
          <button
            type="button"
            onClick={handleGenerateExplanation}
            disabled={aiLoading}
            className="inline-flex items-center gap-1.5 text-sm text-amber-700 hover:text-amber-800 disabled:opacity-50"
          >
            {aiLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            {aiLoading ? 'Üretiliyor...' : 'AI taslak öner'}
          </button>
        </div>
        <textarea
          id="explanation"
          name="explanation"
          value={formData.explanation ?? ''}
          onChange={handleChange}
          rows={5}
          placeholder="Hadis hakkında kısa, kaynağa sadık bir açıklama. AI taslağını mutlaka kontrol edip düzenleyin."
          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-amber-500 focus:ring-amber-500"
        />
        {aiError && <p className="mt-1 text-sm text-red-600">{aiError}</p>}
        <p className="mt-1 text-xs text-gray-500">
          AI yalnızca taslak üretir; içerik siz kaydedene kadar yayınlanmaz.
        </p>
      </div>

      <button
        type="submit"
        disabled={isLoading}
        className="w-full bg-amber-600 text-white px-4 py-2 rounded-md hover:bg-amber-700 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:ring-offset-2 disabled:opacity-50"
      >
        {isLoading ? 'Kaydediliyor...' : 'Kaydet'}
      </button>
    </form>
  );
}