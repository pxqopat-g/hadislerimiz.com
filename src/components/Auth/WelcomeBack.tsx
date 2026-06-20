import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { getUserStats } from '../../services/userService';

export function WelcomeBack() {
  const { user } = useAuth();
  const [readToday, setReadToday] = useState<number | null>(null);

  useEffect(() => {
    if (!user) return;
    getUserStats()
      .then((s) => setReadToday(s.read_today))
      .catch(() => setReadToday(0));
  }, [user]);

  if (!user) return null;

  const name = user.display_name || user.first_name || user.email.split('@')[0];

  return (
    <div className="mb-8 theme-welcome-banner">
      <h2 className="text-xl font-islamic font-semibold text-gray-900 mb-2">
        Tekrar hoş geldiniz, {name}
      </h2>
      {readToday === null ? (
        <p className="text-gray-600 text-sm">Yükleniyor...</p>
      ) : readToday === 0 ? (
        <p className="text-gray-700 text-sm">
          Bugün henüz hadis okumadınız. Allah (c.c.) rızası için bir hadis ile güne başlayın.{' '}
          <Link to="/hadisler" className="text-amber-700 font-medium hover:underline">
            Hemen okuyun
          </Link>
        </p>
      ) : (
        <p className="text-gray-700 text-sm">
          Bugün <strong>{readToday}</strong> hadis okudunuz — Allah (c.c.) kabul etsin. İlerlemenizi{' '}
          <Link to="/giris" className="text-amber-700 font-medium hover:underline">
            profilinizden
          </Link>{' '}
          takip edebilirsiniz.
        </p>
      )}
    </div>
  );
}
