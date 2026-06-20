import React from 'react';
import { Menu, X, Shield } from 'lucide-react';
import { SearchBar } from '../Search/SearchBar';
import { navigationItems } from './navigationItems';
import { useIsAdmin } from '../../hooks/useIsAdmin';

interface MobileMenuProps {
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
}

export function MobileMenu({ isOpen, setIsOpen }: MobileMenuProps) {
  const { isAdmin } = useIsAdmin();

  return (
    <div className="md:hidden">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="inline-flex items-center justify-center p-2 rounded-md text-amber-600 hover:text-amber-700 hover:bg-amber-50 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-amber-500"
        aria-expanded={isOpen}
        aria-label={isOpen ? 'Menüyü kapat' : 'Menüyü aç'}
      >
        {isOpen ? (
          <X size={24} className="block" aria-hidden="true" />
        ) : (
          <Menu size={24} className="block" aria-hidden="true" />
        )}
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 right-0 bg-white border-b border-gray-200 py-2 shadow-lg">
          <div className="px-4 py-2">
            <SearchBar />
          </div>
          {navigationItems.map((item) => (
            <a
              key={item.name}
              href={item.href}
              className="block px-4 py-2 text-gray-700 hover:bg-amber-50 hover:text-amber-600"
              onClick={() => setIsOpen(false)}
            >
              {item.name}
            </a>
          ))}
          {isAdmin && (
            <a
              href="/admin"
              className="flex items-center gap-2 px-4 py-2 text-amber-700 hover:bg-amber-50 border-t border-amber-100 mt-1"
              onClick={() => setIsOpen(false)}
            >
              <Shield className="w-4 h-4" />
              Yönetici Paneli
            </a>
          )}
        </div>
      )}
    </div>
  );
}