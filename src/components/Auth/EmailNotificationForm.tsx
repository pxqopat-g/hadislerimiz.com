import React, { useEffect, useState } from 'react';
import { Bell } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { updateNotificationPreferences } from '../../services/authService';

export function EmailNotificationForm() {
  const { user, setUser } = useAuth();
  const [reengagement, setReengagement] = useState(user?.email_notify_reengagement ?? true);
  const [weeklyStats, setWeeklyStats] = useState(user?.email_notify_weekly_stats ?? false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setReengagement(user.email_notify_reengagement ?? true);
      setWeeklyStats(user.email_notify_weekly_stats ?? false);
    }
  }, [user]);

  if (!user) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    setError(null);
    try {
      const updated = await updateNotificationPreferences({
        email_notify_reengagement: reengagement,
        email_notify_weekly_stats: weeklyStats,
      });
      setUser(updated);
      setMessage('Bildirim tercihleriniz kaydedildi.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kaydedilemedi');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-lg">
      <div className="flex items-start gap-3 text-sm text-gray-600">
        <Bell className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
        <p>
          Bilgilendirme e-postalarını buradan yönetebilirsiniz. Pazarlama amaçlı toplu mail
          gönderilmez; yalnızca seçtiğiniz bildirimler iletilir.
        </p>
      </div>

      <label className="flex items-start gap-3 cursor-pointer">
        <input
          type="checkbox"
          checked={reengagement}
          onChange={(e) => setReengagement(e.target.checked)}
          autoComplete="off"
          className="theme-checkbox mt-1"
        />
        <span>
          <span className="block font-medium text-gray-900">Hatırlatma e-postaları</span>
          <span className="block text-sm text-gray-500 mt-0.5">
            Uzun süre giriş yapmadığınızda sizi özlediğimizi hatırlatan nazik bir e-posta alın.
          </span>
        </span>
      </label>

      <label className="flex items-start gap-3 cursor-pointer">
        <input
          type="checkbox"
          checked={weeklyStats}
          onChange={(e) => setWeeklyStats(e.target.checked)}
          autoComplete="off"
          className="theme-checkbox mt-1"
        />
        <span>
          <span className="block font-medium text-gray-900">Haftalık okuma özeti</span>
          <span className="block text-sm text-gray-500 mt-0.5">
            Her hafta okuduğunuz hadis sayısı ve favorilerinizin özeti e-posta ile gelsin.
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
