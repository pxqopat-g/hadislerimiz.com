import React, { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { deleteAccount } from '../../services/authService';

export function DeleteAccountForm() {
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirmText, setConfirmText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canDelete = password.length > 0 && confirmText === 'SİL';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canDelete) return;

    if (!window.confirm('Hesabınız kalıcı olarak silinecek. Emin misiniz?')) {
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await deleteAccount(password);
      await signOut();
      navigate('/', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Hesap silinemedi');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-lg border border-red-200 rounded-xl p-6 bg-red-50/50">
      <div className="flex items-start gap-3 mb-4">
        <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
        <div>
          <h3 className="font-semibold text-red-900">Üyeliği Sil</h3>
          <p className="text-sm text-red-800/80 mt-1">
            Bu işlem geri alınamaz. Favorileriniz, okuma geçmişiniz ve profil bilgileriniz
            kalıcı olarak silinir.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="delete-password" className="block text-sm font-medium text-gray-700 mb-1">
            Şifreniz
          </label>
          <input
            id="delete-password"
            name="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-red-400/50 focus:border-red-400"
            autoComplete="current-password"
          />
        </div>
        <div>
          <label htmlFor="delete-confirm" className="block text-sm font-medium text-gray-700 mb-1">
            Onay için <strong>SİL</strong> yazın
          </label>
          <input
            id="delete-confirm"
            name="delete-confirm"
            type="text"
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            autoComplete="off"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-red-400/50 focus:border-red-400"
            placeholder="SİL"
          />
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={!canDelete || loading}
          className="bg-red-600 text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-red-700 disabled:opacity-50"
        >
          {loading ? 'Siliniyor...' : 'Hesabımı Kalıcı Olarak Sil'}
        </button>
      </form>
    </div>
  );
}
