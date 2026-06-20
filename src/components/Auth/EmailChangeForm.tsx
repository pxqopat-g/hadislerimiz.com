import React, { useState } from 'react';
import { ApiClientError } from '../../types/api';
import { requestEmailChange, resendVerification } from '../../services/authService';
import { useAuth } from '../../hooks/useAuth';
import { AuthError } from './AuthError';

export function EmailChangeForm() {
  const { user, refreshUser } = useAuth();
  const [newEmail, setNewEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await requestEmailChange(newEmail);
      setSuccess(res.message);
      setNewEmail('');
      await refreshUser();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'İşlem başarısız');
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    setResendLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await resendVerification();
      setSuccess(res.message);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Gönderim başarısız');
    } finally {
      setResendLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <AuthError message={error} />
      {success && <div className="text-green-700 text-sm bg-green-50 p-2 rounded">{success}</div>}

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Mevcut E-posta</label>
        <input
          id="current-email"
          name="email"
          type="email"
          value={user?.email || ''}
          disabled
          autoComplete="email"
          className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-gray-50 text-gray-600"
        />
      </div>

      {user?.pending_email && (
        <div className="text-amber-700 text-sm bg-amber-50 p-3 rounded-lg">
          <strong>{user.pending_email}</strong> adresine doğrulama bağlantısı gönderildi.
          Onaylanana kadar mevcut e-postanız geçerlidir.
        </div>
      )}

      {!user?.email_verified_at && (
        <div className="text-amber-700 text-sm bg-amber-50 p-3 rounded-lg">
          E-posta adresiniz henüz doğrulanmadı.
          <button
            type="button"
            onClick={handleResendVerification}
            disabled={resendLoading}
            className="block mt-2 text-amber-800 underline disabled:opacity-50"
          >
            {resendLoading ? 'Gönderiliyor...' : 'Doğrulama e-postasını tekrar gönder'}
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Yeni E-posta</label>
          <input
            id="new-email"
            name="new-email"
            type="email"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            required
            autoComplete="email"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="bg-amber-600 text-white px-4 py-2 rounded-lg disabled:opacity-50"
        >
          {loading ? 'Gönderiliyor...' : 'E-posta Değişikliği İste'}
        </button>
      </form>
    </div>
  );
}
