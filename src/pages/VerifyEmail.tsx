import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ApiClientError } from '../types/api';
import { verifyEmail } from '../services/authService';
import { PageShell } from '../components/PageShell/PageShell';
import { useSEO } from '../hooks/useSEO';

export function VerifyEmail() {
  useSEO({ title: 'E-posta Doğrulama', noindex: true });
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [status, setStatus] = useState<'loading' | 'ok' | 'error'>('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setMessage('Geçersiz doğrulama bağlantısı');
      return;
    }

    verifyEmail(token)
      .then((res) => {
        setStatus('ok');
        setMessage(res.message);
      })
      .catch((err) => {
        setStatus('error');
        setMessage(err instanceof ApiClientError ? err.message : 'Doğrulama başarısız');
      });
  }, [token]);

  return (
    <PageShell variant="narrow">
      <div className="bg-white rounded-xl shadow-lg p-8 text-center">
        {status === 'loading' && <p className="text-gray-600">Doğrulanıyor...</p>}
        {status === 'ok' && (
          <>
            <p className="text-green-700 mb-4">{message}</p>
            <Link to="/giris" className="text-amber-600 font-medium">Giriş yap</Link>
          </>
        )}
        {status === 'error' && (
          <>
            <p className="text-red-600 mb-4">{message}</p>
            <Link to="/giris" className="text-amber-600">Giriş sayfasına dön</Link>
          </>
        )}
      </div>
    </PageShell>
  );
}
