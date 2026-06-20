import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ApiClientError } from '../types/api';
import { forgotPassword } from '../services/authService';
import { AuthError } from '../components/Auth/AuthError';
import { PageHeader } from '../components/PageHeader/PageHeader';
import { PageShell } from '../components/PageShell/PageShell';
import { useSEO } from '../hooks/useSEO';

export function ForgotPassword() {
  useSEO({ title: 'Şifremi Unuttum', noindex: true });
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await forgotPassword(email);
      setSuccess(res.message);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'İşlem başarısız');
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageShell variant="narrow">
      <PageHeader title="Şifremi Unuttum" />
      <div className="bg-white rounded-xl shadow-lg p-8">
        <form onSubmit={handleSubmit} className="space-y-4">
          <AuthError message={error} />
          {success && <div className="text-green-700 text-sm bg-green-50 p-3 rounded">{success}</div>}
          <input
            id="forgot-password-email"
            name="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="E-posta adresiniz"
            required
            autoComplete="email"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-amber-600 text-white py-3 rounded-lg disabled:opacity-50"
          >
            {loading ? 'Gönderiliyor...' : 'Sıfırlama Bağlantısı Gönder'}
          </button>
        </form>
        <Link to="/giris" className="block text-center mt-4 text-amber-600 text-sm">
          Giriş sayfasına dön
        </Link>
      </div>
    </PageShell>
  );
}
