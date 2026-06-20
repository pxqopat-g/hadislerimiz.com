import React, { useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import { ApiClientError } from '../../types/api';
import { updateAvatarPreset, uploadAvatar } from '../../services/authService';
import { useAuth } from '../../hooks/useAuth';
import { UserAvatar } from '../Navigation/UserAvatar';
import { AuthError } from './AuthError';

const PRESETS = [
  { id: 'amber', class: 'bg-amber-500' },
  { id: 'emerald', class: 'bg-emerald-500' },
  { id: 'sky', class: 'bg-sky-500' },
  { id: 'violet', class: 'bg-violet-500' },
  { id: 'rose', class: 'bg-rose-500' },
  { id: 'orange', class: 'bg-orange-500' },
  { id: 'teal', class: 'bg-teal-500' },
  { id: 'indigo', class: 'bg-indigo-500' },
];

export function AvatarSelector() {
  const { user, refreshUser, setUser } = useAuth();
  const fileRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handlePreset = async (preset: string) => {
    setLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const updated = await updateAvatarPreset(preset);
      setUser(updated);
      setSuccess('Avatar güncellendi');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Güncelleme başarısız');
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const updated = await uploadAvatar(file);
      setUser(updated);
      await refreshUser();
      setSuccess('Fotoğraf yüklendi');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Yükleme başarısız');
    } finally {
      setLoading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="space-y-4">
      <AuthError message={error} />
      {success && <div className="text-green-700 text-sm bg-green-50 p-2 rounded">{success}</div>}

      <div className="flex items-center gap-4">
        <UserAvatar user={user} size="md" />
        <div>
          <p className="text-sm font-medium text-gray-900">Mevcut Avatar</p>
          <p className="text-xs text-gray-500">Hazır renk veya fotoğraf seçebilirsiniz</p>
        </div>
      </div>

      <div>
        <p className="text-sm font-medium text-gray-700 mb-2">Hazır Avatarlar</p>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              disabled={loading}
              onClick={() => handlePreset(preset.id)}
              className={`w-10 h-10 rounded-full ${preset.class} ring-2 ring-offset-2 transition-all ${
                user?.avatar_type === 'preset' && user?.avatar_value === preset.id
                  ? 'ring-amber-500 scale-110'
                  : 'ring-transparent hover:ring-gray-300'
              }`}
              aria-label={`Avatar ${preset.id}`}
            />
          ))}
        </div>
      </div>

      <div>
        <p className="text-sm font-medium text-gray-700 mb-2">Fotoğraf Yükle</p>
        <input
          ref={fileRef}
          type="file"
          name="avatar"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleUpload}
          autoComplete="off"
          className="hidden"
        />
        <button
          type="button"
          disabled={loading}
          onClick={() => fileRef.current?.click()}
          className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 disabled:opacity-50"
        >
          <Upload className="w-4 h-4" />
          {loading ? 'Yükleniyor...' : 'Fotoğraf Seç (max 2MB)'}
        </button>
      </div>
    </div>
  );
}
