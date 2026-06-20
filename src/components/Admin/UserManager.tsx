import React, { useEffect, useState } from 'react';
import { getAdminUsers, updateAdminUser, deleteAdminUser } from '../../services/adminService';
import type { ApiUser } from '../../types/api';

function UserRow({ user, onUpdated }: { user: ApiUser; onUpdated: () => void }) {
  const [email, setEmail] = useState(user.email);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setEmail(user.email);
  }, [user.email]);

  const saveEmail = async () => {
    if (email.trim() === user.email) return;
    setSaving(true);
    try {
      await updateAdminUser(user.id, { email: email.trim() });
      onUpdated();
    } catch {
      alert('E-posta güncellenemedi.');
      setEmail(user.email);
    } finally {
      setSaving(false);
    }
  };

  const toggleVerified = async () => {
    await updateAdminUser(user.id, { email_verified: !user.email_verified_at });
    onUpdated();
  };

  return (
    <tr className="border-t">
      <td className="px-4 py-2">
        <div className="flex items-center gap-2 min-w-[200px]">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onBlur={saveEmail}
            className="border rounded px-2 py-1 flex-1 min-w-0 text-sm"
            disabled={saving}
          />
          {email.trim() !== user.email && (
            <button
              type="button"
              onClick={saveEmail}
              disabled={saving}
              className="text-xs text-amber-700 hover:underline whitespace-nowrap"
            >
              Kaydet
            </button>
          )}
        </div>
      </td>
      <td className="px-4 py-2">{user.display_name || '—'}</td>
      <td className="px-4 py-2">
        <select
          value={user.role}
          onChange={(e) => updateAdminUser(user.id, { role: e.target.value }).then(onUpdated)}
          className="border rounded px-2 py-1"
        >
          <option value="user">Kullanıcı</option>
          <option value="admin">Admin</option>
          <option value="super_admin">Süper Admin</option>
        </select>
      </td>
      <td className="px-4 py-2">
        <div className="flex items-center gap-2">
          <span className={user.email_verified_at ? 'text-green-700' : 'text-gray-400'}>
            {user.email_verified_at ? 'Doğrulandı' : 'Bekliyor'}
          </span>
          <button
            type="button"
            onClick={toggleVerified}
            className="text-xs text-amber-700 hover:underline whitespace-nowrap"
          >
            {user.email_verified_at ? 'Kaldır' : 'Aktifleştir'}
          </button>
        </div>
      </td>
      <td className="px-4 py-2">
        <button
          onClick={() => {
            if (confirm('Kullanıcı silinsin mi?')) deleteAdminUser(user.id).then(onUpdated);
          }}
          className="text-red-600 text-xs"
        >
          Sil
        </button>
      </td>
    </tr>
  );
}

export function UserManager() {
  const [users, setUsers] = useState<ApiUser[]>([]);

  const load = async () => {
    const data = (await getAdminUsers()) as ApiUser[];
    setUsers(data);
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="bg-white rounded-xl shadow overflow-x-auto">
      <table className="min-w-full text-sm">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-4 py-2 text-left">E-posta</th>
            <th className="px-4 py-2 text-left">Ad</th>
            <th className="px-4 py-2 text-left">Rol</th>
            <th className="px-4 py-2 text-left">Doğrulama</th>
            <th className="px-4 py-2"></th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <UserRow key={u.id} user={u} onUpdated={load} />
          ))}
        </tbody>
      </table>
    </div>
  );
}
