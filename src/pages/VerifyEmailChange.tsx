import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { confirmEmailChange } from '../services/authService';
import { PageShell } from '../components/PageShell/PageShell';
import { useSEO } from '../hooks/useSEO';

export function VerifyEmailChange() {
  useSEO({ title: 'E-posta Değişikliği', noindex: true });
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const token = searchParams.get('token');
    if (!token) {
      setStatus('error');
      setMessage('Geçersiz bağlantı');
      return;
    }

    confirmEmailChange(token)
      .then((res) => {
        setStatus('success');
        setMessage(res.message);
      })
      .catch((err: Error) => {
        setStatus('error');
        setMessage(err.message || 'Doğrulama başarısız');
      });
  }, [searchParams]);

  return (
    <PageShell variant="narrow">
      <div className="bg-white rounded-xl shadow-lg p-8 text-center">
        {status === 'loading' && <p className="text-gray-600">E-posta değişikliği doğrulanıyor...</p>}
        {status === 'success' && (
          <>
            <p className="text-green-700 mb-4">{message}</p>
            <Link to="/giris" className="text-amber-600 hover:underline">
              Profilime git
            </Link>
          </>
        )}
        {status === 'error' && (
          <>
            <p className="text-red-600 mb-4">{message}</p>
            <Link to="/giris" className="text-amber-600 hover:underline">
              Giriş sayfasına dön
            </Link>
          </>
        )}
      </div>
    </PageShell>
  );
}
