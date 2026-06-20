import React, { useState } from 'react';
import { Menu, X, Search, User, Heart, History, Shield, LogOut } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { navigationItems } from './navigationItems';
import { isNavItemActive } from '../../utils/navActive';
import { useAuth } from '../../hooks/useAuth';
import { useIsAdmin } from '../../hooks/useIsAdmin';
import { UserAvatar } from './UserAvatar';
import type { HeaderColorTheme, HeaderVariant } from './headerVariant';

interface MobileNavProps {
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  variant?: HeaderVariant;
  colorTheme?: HeaderColorTheme;
}

export function MobileNav({ isOpen, setIsOpen, variant = 'default', colorTheme = 'default' }: MobileNavProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const { user, signOut } = useAuth();
  const { isAdmin } = useIsAdmin();
  const isHero = variant === 'hero';
  const isBayram = colorTheme === 'bayram';

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      navigate(`/arama?q=${encodeURIComponent(query.trim())}`);
      setQuery('');
      setIsOpen(false);
    }
  };

  const close = () => setIsOpen(false);

  return (
    <div className="md:hidden">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`p-2 rounded-full transition-colors ${
          isHero ? 'hover:bg-white/10' : isBayram ? 'hover:bg-green-50' : 'hover:bg-amber-50'
        }`}
        aria-label={isOpen ? 'Menüyü kapat' : 'Menüyü aç'}
      >
        {isOpen ? (
          <X className={`w-5 h-5 ${isHero ? (isBayram ? 'text-green-100' : 'text-amber-100') : isBayram ? 'text-green-600' : 'text-amber-600'}`} />
        ) : (
          <Menu className={`w-5 h-5 ${isHero ? (isBayram ? 'text-green-100' : 'text-amber-100') : isBayram ? 'text-green-600' : 'text-amber-600'}`} />
        )}
      </button>

      {isOpen && (
        <div className="fixed left-0 right-0 top-14 z-[60] bg-white border-b border-amber-100 shadow-xl max-h-[calc(100vh-3.5rem)] overflow-y-auto">
          {user && (
            <div className="px-4 pt-4 pb-3 border-b border-amber-100">
              <div className="flex items-center gap-3">
                <UserAvatar user={user} size="md" />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {user.display_name || user.first_name || user.email.split('@')[0]}
                  </p>
                  <p className="text-xs text-gray-500 truncate">{user.email}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 mt-3">
                <Link
                  to="/giris"
                  onClick={close}
                  className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-amber-50 text-amber-800"
                >
                  <User className="w-3.5 h-3.5" />
                  Profil
                </Link>
                <Link
                  to="/giris?section=favorites"
                  onClick={close}
                  className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-gray-100 text-gray-700"
                >
                  <Heart className="w-3.5 h-3.5" />
                  Favoriler
                </Link>
                <Link
                  to="/giris?section=history"
                  onClick={close}
                  className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-gray-100 text-gray-700"
                >
                  <History className="w-3.5 h-3.5" />
                  Geçmiş
                </Link>
                {isAdmin && (
                  <Link
                    to="/admin"
                    onClick={close}
                    className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-amber-100 text-amber-800"
                  >
                    <Shield className="w-3.5 h-3.5" />
                    Yönetici
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => {
                    close();
                    void signOut();
                  }}
                  className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-gray-100 text-gray-700"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Çıkış
                </button>
              </div>
            </div>
          )}

          {!user && (
            <div className="px-4 pt-4 pb-3 border-b border-amber-100 flex gap-2">
              <Link
                to="/giris"
                onClick={close}
                className="flex-1 text-center text-sm font-medium py-2 rounded-lg border border-amber-200 text-amber-700"
              >
                Giriş Yap
              </Link>
              <Link
                to="/giris?tab=register"
                onClick={close}
                className="flex-1 text-center text-sm font-medium py-2 rounded-lg bg-amber-600 text-white"
              >
                Kayıt Ol
              </Link>
            </div>
          )}

          <div className="px-4 pt-4 pb-2 md:hidden">
            <form onSubmit={handleSearch} className="relative">
              <input
                type="search"
                name="q"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Ara"
                autoComplete="off"
                className="theme-search-input w-full pl-9 pr-4 py-2 text-sm rounded-full focus:outline-none focus:ring-2 focus:ring-amber-400/50 focus:border-amber-400 transition-all"
              />
              <Search className="theme-search-icon absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 pointer-events-none" />
            </form>
          </div>

          <nav className="px-3 pb-4 grid grid-cols-2 gap-1">
            {navigationItems.map((item) => {
              const isActive = isNavItemActive(location.pathname, item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  onClick={close}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    isActive ? 'nav-link-active' : 'nav-link'
                  }`}
                >
                  <Icon className={`w-4 h-4 flex-shrink-0 ${isActive ? 'text-amber-500 nav-link-icon-active' : 'text-gray-400 nav-link-icon'}`} />
                  {item.name}
                </Link>
              );
            })}
          </nav>
        </div>
      )}
    </div>
  );
}
