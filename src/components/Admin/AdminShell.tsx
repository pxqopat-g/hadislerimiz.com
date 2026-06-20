import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, ExternalLink, LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { UserAvatar } from '../Navigation/UserAvatar';
import { Logo } from '../Logo';
import { siteConfig } from '../../constants/siteConfig';
import { AdminLayout, type AdminTab } from './AdminLayout';

interface AdminShellProps {
  activeTab: AdminTab;
  onTabChange: (tab: AdminTab) => void;
  children: React.ReactNode;
}

export function AdminShell({ activeTab, onTabChange, children }: AdminShellProps) {
  const { user, signOut } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const displayName = user?.display_name || user?.first_name || user?.email?.split('@')[0] || 'Yönetici';

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  return (
    <div className="admin-shell min-h-screen bg-gradient-to-br from-amber-50 to-amber-100 flex">
      {sidebarOpen && (
        <button
          type="button"
          className="fixed inset-0 bg-black/30 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-label="Menüyü kapat"
        />
      )}

      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-64 bg-white border-r border-amber-100 shadow-sm transform transition-transform lg:transform-none ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-16 flex items-center gap-2 px-4 border-b border-amber-100">
          <Logo className="w-9 h-9" />
          <div className="min-w-0">
            <p className="text-sm font-islamic font-semibold text-gray-900 truncate leading-tight">{siteConfig.name}</p>
            <p className="text-xs text-amber-700 font-semibold">Admin Paneli</p>
          </div>
          <button
            type="button"
            className="lg:hidden ml-auto p-1 text-gray-400 hover:text-gray-700"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <AdminLayout
          activeTab={activeTab}
          onTabChange={(tab) => {
            onTabChange(tab);
            setSidebarOpen(false);
          }}
        />
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-amber-100 flex items-center justify-between px-4 lg:px-6 flex-shrink-0 shadow-sm">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="lg:hidden p-2 text-gray-500 hover:text-gray-800 rounded-lg hover:bg-amber-50"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="w-5 h-5" />
            </button>
            <Link to="/" className="flex lg:hidden items-center gap-2 min-w-0">
              <Logo className="w-9 h-9 flex-shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-islamic font-semibold text-gray-900 truncate leading-tight">{siteConfig.name}</p>
                <p className="text-xs text-amber-700 font-semibold">Admin Paneli</p>
              </div>
            </Link>
          </div>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen(!menuOpen)}
              className="flex items-center gap-2 pl-1 pr-2 py-1.5 rounded-full hover:bg-amber-50 transition-colors"
              aria-expanded={menuOpen}
              aria-haspopup="true"
            >
              <UserAvatar user={user} size="sm" />
              <span className="text-sm font-medium text-gray-700 hidden sm:block max-w-[140px] truncate">
                {displayName}
              </span>
              <ChevronDown
                className={`w-4 h-4 text-gray-400 transition-transform ${menuOpen ? 'rotate-180' : ''}`}
              />
            </button>

            {menuOpen && (
              <div className="absolute right-0 top-full mt-2 w-52 theme-dropdown rounded-xl shadow-lg border border-amber-100 py-2 z-50">
                <div className="px-4 py-2 theme-dropdown-header border-b border-gray-100">
                  <p className="text-sm font-medium text-gray-900 truncate">{displayName}</p>
                  <p className="text-xs text-gray-500 truncate">{user?.email}</p>
                </div>
                <Link
                  to="/"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-amber-50"
                >
                  <ExternalLink className="w-4 h-4" />
                  Siteye Dön
                </Link>
                <div className="theme-dropdown-divider border-t border-gray-100 mt-1 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      void signOut();
                    }}
                    className="flex items-center gap-2 w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                  >
                    <LogOut className="w-4 h-4" />
                    Çıkış Yap
                  </button>
                </div>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6 overflow-auto admin-panel">
          {children}
        </main>
      </div>
    </div>
  );
}
