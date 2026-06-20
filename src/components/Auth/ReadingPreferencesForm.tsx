import React, { useEffect, useState } from 'react';
import { BookOpen } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { updateReadingPreferences } from '../../services/userService';
import {
  loadReadingPreferences,
  readingPreferencesFromUser,
  saveReadingPreferences,
} from '../../services/readingResumeService';

export function ReadingPreferencesForm() {
  const { user, setUser } = useAuth();
  const [hadithPrompt, setHadithPrompt] = useState(true);
  const [quranAuto, setQuranAuto] = useState(true);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      const prefs = readingPreferencesFromUser(user);
      setHadithPrompt(prefs.hadithResumePromptEnabled);
      setQuranAuto(prefs.quranAutoResumeEnabled);
    } else {
      const prefs = loadReadingPreferences();
      setHadithPrompt(prefs.hadithResumePromptEnabled);
      setQuranAuto(prefs.quranAutoResumeEnabled);
    }
  }, [user]);

  if (!user) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    setError(null);
    try {
      const prefs = {
        hadith_resume_prompt_enabled: hadithPrompt,
        quran_auto_resume_enabled: quranAuto,
      };
      const updated = await updateReadingPreferences(prefs);
      setUser(updated);
      saveReadingPreferences({
        hadithResumePromptEnabled: hadithPrompt,
        quranAutoResumeEnabled: quranAuto,
      });
      setMessage('Okuma tercihleriniz kaydedildi.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kaydedilemedi');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-lg">
      <div className="flex items-start gap-3 text-sm text-gray-600">
        <BookOpen className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
        <p>
          Kaldığınız yerden devam etme davranışını buradan yönetebilirsiniz. Okuma konumunuz
          tarayıcınızda saklanmaya devam eder; yalnızca uyarı ve otomatik yönlendirme ayarları
          değişir.
        </p>
      </div>

      <label className="flex items-start gap-3 cursor-pointer">
        <input
          type="checkbox"
          checked={hadithPrompt}
          onChange={(e) => setHadithPrompt(e.target.checked)}
          autoComplete="off"
          className="theme-checkbox mt-1"
        />
        <span>
          <span className="block font-medium text-gray-900">Hadis kaldığı yerden devam uyarısı</span>
          <span className="block text-sm text-gray-500 mt-0.5">
            Hadis okurken ayrılıp geri döndüğünüzde devam etmek isteyip istemediğinizi soran pencere
            gösterilir.
          </span>
        </span>
      </label>

      <label className="flex items-start gap-3 cursor-pointer">
        <input
          type="checkbox"
          checked={quranAuto}
          onChange={(e) => setQuranAuto(e.target.checked)}
          autoComplete="off"
          className="theme-checkbox mt-1"
        />
        <span>
          <span className="block font-medium text-gray-900">Kur&apos;an otomatik devam</span>
          <span className="block text-sm text-gray-500 mt-0.5">
            Kur&apos;an sayfasına döndüğünüzde son okuduğunuz sureye otomatik yönlendirilirsiniz (ayet
            numarası URL&apos;de yoksa sayfa başından başlar).
          </span>
        </span>
      </label>

      {message && <p className="text-sm text-green-700">{message}</p>}
      {error && <p className="text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={loading}
        className="bg-amber-600 text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-amber-700 disabled:opacity-50"
      >
        {loading ? 'Kaydediliyor...' : 'Tercihleri Kaydet'}
      </button>
    </form>
  );
}
