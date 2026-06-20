import React from 'react';
import { User } from 'lucide-react';
import type { ApiUser } from '../../types/api';

const PRESET_COLORS: Record<string, string> = {
  amber: 'bg-amber-500',
  emerald: 'bg-emerald-500',
  sky: 'bg-sky-500',
  violet: 'bg-violet-500',
  rose: 'bg-rose-500',
  orange: 'bg-orange-500',
  teal: 'bg-teal-500',
  indigo: 'bg-indigo-500',
};

interface UserAvatarProps {
  user: ApiUser | null;
  size?: 'sm' | 'md';
  className?: string;
}

function getInitials(user: ApiUser): string {
  const name = user.display_name || user.first_name || user.email;
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

export function UserAvatar({ user, size = 'sm', className = '' }: UserAvatarProps) {
  const sizeClass = size === 'sm' ? 'w-8 h-8 text-xs' : 'w-10 h-10 text-sm';

  if (!user) {
    return (
      <div className={`${sizeClass} rounded-full bg-gray-100 flex items-center justify-center ${className}`}>
        <User className="w-4 h-4 text-gray-400" />
      </div>
    );
  }

  if (user.avatar_type === 'upload' && user.avatar_value) {
    return (
      <img
        src={user.avatar_value}
        alt="Kullanıcı avatarı"
        className={`${sizeClass} rounded-full object-cover ${className}`}
      />
    );
  }

  const preset = user.avatar_value || 'amber';
  const bg = PRESET_COLORS[preset] || PRESET_COLORS.amber;

  return (
    <div
      className={`${sizeClass} rounded-full ${bg} text-white font-semibold flex items-center justify-center ${className}`}
    >
      {getInitials(user)}
    </div>
  );
}
