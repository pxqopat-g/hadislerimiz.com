import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, Menu } from 'lucide-react';
import { navigationItems } from './navigationItems';
import { isNavItemActive } from '../../utils/navActive';
import type { HeaderColorTheme, HeaderVariant } from './headerVariant';

interface NavMenuDropdownProps {
  variant?: HeaderVariant;
  colorTheme?: HeaderColorTheme;
}

export function NavMenuDropdown({ variant = 'default', colorTheme = 'default' }: NavMenuDropdownProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const location = useLocation();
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

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  return (
    <div className="relative flex-shrink-0" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-sm font-medium transition-colors ${
          isHero
            ? isBayram
              ? 'text-green-100 hover:bg-white/10 hover:text-green-50'
              : 'text-amber-100 hover:bg-white/10 hover:text-amber-50'
            : isBayram
              ? 'text-gray-600 hover:bg-gray-50 hover:text-green-600'
              : 'text-gray-600 hover:bg-gray-50 hover:text-amber-600'
        }`}
        aria-expanded={open}
        aria-haspopup="true"
      >
        <Menu className="w-4 h-4" />
        <span>Menü</span>
        <ChevronDown
          className={`w-3.5 h-3.5 transition-transform ${open ? 'rotate-180' : ''} ${
            isHero ? 'text-amber-200/70' : ''
          }`}
        />
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-56 theme-dropdown rounded-xl shadow-lg border border-amber-100 py-2 z-[60] max-h-[70vh] overflow-y-auto">
          <nav className="flex flex-col">
            {navigationItems.map((item) => {
              const isActive = isNavItemActive(location.pathname, item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  onClick={() => setOpen(false)}
                  className={`theme-dropdown-item gap-2.5 text-sm font-medium ${
                    isActive ? 'theme-dropdown-item-active' : ''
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
