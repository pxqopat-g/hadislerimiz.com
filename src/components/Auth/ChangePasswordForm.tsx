import React, { useState } from 'react';
import { ApiClientError } from '../../types/api';
import { changePassword } from '../../services/authService';
import { AuthError } from './AuthError';

export function ChangePasswordForm() {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (next !== confirm) {
      setError('Yeni şifreler eşleşmiyor');
      return;
    }
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      await changePassword(current, next);
      setSuccess('Şifre güncellendi');
      setCurrent('');
      setNext('');
      setConfirm('');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Şifre değiştirilemedi');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <AuthError message={error} />
      {success && <div className="text-green-700 text-sm bg-green-50 p-2 rounded">{success}</div>}

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Mevcut şifre</label>
        <input
          id="change-password-current"
          name="current-password"
          type="password"
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
          required
          autoComplete="current-password"
          className="w-full px-4 py-2 border border-gray-300 rounded-lg"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Yeni şifre</label>
        <input
          id="change-password-new"
          name="new-password"
          type="password"
          value={next}
          onChange={(e) => setNext(e.target.value)}
          required
          minLength={8}
          autoComplete="new-password"
          className="w-full px-4 py-2 border border-gray-300 rounded-lg"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Yeni şifre (tekrar)</label>
        <input
          id="change-password-confirm"
          name="new-password"
          type="password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          required
          minLength={8}
          autoComplete="new-password"
          className="w-full px-4 py-2 border border-gray-300 rounded-lg"
        />
      </div>
      <button
        type="submit"
        disabled={loading}
        className="bg-amber-600 text-white px-4 py-2 rounded-lg disabled:opacity-50"
      >
        {loading ? 'Kaydediliyor...' : 'Şifreyi Güncelle'}
      </button>
    </form>
  );
}
