import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, Heart, History, LogOut, Shield, User } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useIsAdmin } from '../../hooks/useIsAdmin';
import { UserAvatar } from './UserAvatar';
import type { HeaderColorTheme, HeaderVariant } from './headerVariant';

interface UserMenuProps {
  variant?: HeaderVariant;
  colorTheme?: HeaderColorTheme;
}

export function UserMenu({ variant = 'default', colorTheme = 'default' }: UserMenuProps) {
  const { user, loading, signOut } = useAuth();
  const { isAdmin } = useIsAdmin();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const isHero = variant === 'hero';
  const isBayram = colorTheme === 'bayram';

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  if (loading) {
    return <div className="w-20 h-8 bg-gray-100 rounded-full animate-pulse" />;
  }

  if (!user) {
    return (
      <div className="flex items-center gap-2 flex-shrink-0">
        <Link
          to="/giris"
          className={`text-xs lg:text-sm font-medium px-2 py-1.5 rounded-lg transition-colors whitespace-nowrap ${
            isHero
              ? isBayram
                ? 'text-green-100 hover:text-green-50 hover:bg-white/10'
                : 'text-amber-100 hover:text-amber-50 hover:bg-white/10'
              : isBayram
                ? 'text-gray-600 hover:text-green-700 hover:bg-green-50'
                : 'text-gray-600 hover:text-amber-700 hover:bg-amber-50'
          }`}
        >
          Giriş Yap
        </Link>
        <Link
          to="/giris?tab=register"
          className={`text-xs lg:text-sm font-medium px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap ${
            isHero
              ? isBayram
                ? 'border border-green-200/50 text-green-50 hover:bg-white/10'
                : 'border border-amber-200/50 text-amber-50 hover:bg-white/10'
              : isBayram
                ? 'bg-green-600 text-white hover:bg-green-700'
                : 'bg-amber-600 text-white hover:bg-amber-700'
          }`}
        >
          Kayıt Ol
        </Link>
      </div>
    );
  }

  const displayLabel = user.display_name || user.first_name || user.email.split('@')[0];

  return (
    <div className="relative flex-shrink-0" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={`flex items-center gap-2 pl-1 pr-2 py-1 rounded-full transition-colors ${
          isHero ? 'hover:bg-white/10' : isBayram ? 'hover:bg-green-50' : 'hover:bg-amber-50'
        }`}
        aria-expanded={open}
        aria-haspopup="true"
      >
        <UserAvatar user={user} size="sm" />
        <span
          className={`hidden lg:block text-sm font-medium max-w-[120px] truncate ${
            isHero ? (isBayram ? 'text-green-100' : 'text-amber-100') : 'text-gray-700'
          }`}
        >
          {displayLabel}
        </span>
        <ChevronDown
          className={`w-4 h-4 transition-transform ${open ? 'rotate-180' : ''} ${
            isHero ? 'text-amber-200/70' : 'text-gray-400'
          }`}
        />
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-56 theme-dropdown rounded-xl shadow-lg border border-amber-100 py-2 z-[60]">
          <div className="px-4 py-2 theme-dropdown-header border-b border-gray-100">
            <p className="text-sm font-medium text-gray-900 truncate">{displayLabel}</p>
            <p className="text-xs text-gray-500 truncate">{user.email}</p>
            {!user.email_verified_at && (
              <p className="text-xs text-amber-600 mt-1">E-posta doğrulanmadı</p>
            )}
          </div>
          <Link
            to="/giris"
            onClick={() => setOpen(false)}
            className="theme-dropdown-item"
          >
            <User className="w-4 h-4" />
            Profilim
          </Link>
          <Link
            to="/giris?section=favorites"
            onClick={() => setOpen(false)}
            className="theme-dropdown-item"
          >
            <Heart className="w-4 h-4" />
            Favorilerim
          </Link>
          <Link
            to="/giris?section=history"
            onClick={() => setOpen(false)}
            className="theme-dropdown-item"
          >
            <History className="w-4 h-4" />
            Okuma Geçmişim
          </Link>
          {isAdmin && (
            <Link
              to="/admin"
              onClick={() => setOpen(false)}
              className="theme-dropdown-item text-amber-700"
            >
              <Shield className="w-4 h-4" />
              Yönetici Paneli
            </Link>
          )}
          <div className="theme-dropdown-divider border-t border-gray-100 mt-1 pt-1">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                void signOut();
              }}
              className="theme-dropdown-logout theme-dropdown-item hover:bg-gray-50"
            >
              <LogOut className="w-4 h-4" />
              Çıkış Yap
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
