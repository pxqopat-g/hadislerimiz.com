import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ApiClientError } from '../types/api';
import { resetPassword } from '../services/authService';
import { AuthError } from '../components/Auth/AuthError';
import { PageHeader } from '../components/PageHeader/PageHeader';
import { PageShell } from '../components/PageShell/PageShell';
import { useSEO } from '../hooks/useSEO';

export function ResetPassword() {
  useSEO({ title: 'Şifre Sıfırla', noindex: true });
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirm) {
      setError('Şifreler eşleşmiyor');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await resetPassword(token, password);
      setSuccess(true);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Şifre sıfırlanamadı');
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <PageShell variant="narrow">
        <p className="text-center text-red-600">Geçersiz sıfırlama bağlantısı</p>
        <Link to="/giris" className="block text-center text-amber-600 mt-4">Giriş yap</Link>
      </PageShell>
    );
  }

  return (
    <PageShell variant="narrow">
      <PageHeader title="Yeni Şifre" />
      <div className="bg-white rounded-xl shadow-lg p-8">
        {success ? (
          <div className="text-center">
            <p className="text-green-700 mb-4">Şifreniz güncellendi.</p>
            <Link to="/giris" className="text-amber-600 font-medium">Giriş yap</Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <AuthError message={error} />
            <input
              id="reset-password"
              name="new-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Yeni şifre"
              required
              minLength={8}
              autoComplete="new-password"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg"
            />
            <input
              id="reset-password-confirm"
              name="new-password"
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="Yeni şifre (tekrar)"
              required
              minLength={8}
              autoComplete="new-password"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-amber-600 text-white py-3 rounded-lg disabled:opacity-50"
            >
              {loading ? 'Kaydediliyor...' : 'Şifreyi Güncelle'}
            </button>
          </form>
        )}
      </div>
    </PageShell>
  );
}
