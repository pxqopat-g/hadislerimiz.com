import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';
import { isNavItemActive } from '../../utils/navActive';
import type { HeaderColorTheme, HeaderVariant } from './headerVariant';

interface NavLinkProps {
  href: string;
  children: React.ReactNode;
  icon?: LucideIcon;
  variant?: HeaderVariant;
  colorTheme?: HeaderColorTheme;
}

export function NavLink({ href, children, icon: Icon, variant = 'default', colorTheme = 'default' }: NavLinkProps) {
  const location = useLocation();
  const isActive = isNavItemActive(location.pathname, href);
  const isHero = variant === 'hero';
  const isBayram = colorTheme === 'bayram';

  return (
    <Link
      to={href}
      className={`relative flex items-center gap-1.5 px-2.5 py-1.5 text-sm font-medium rounded-full whitespace-nowrap transition-all duration-200 ${
        isHero
          ? isActive
            ? 'bg-white/10 ' + (isBayram ? 'text-green-50' : 'text-amber-50')
            : isBayram
              ? 'text-green-100/90 hover:bg-white/10 hover:text-green-50'
              : 'text-amber-100/90 hover:bg-white/10 hover:text-amber-50'
          : isActive
            ? isBayram
              ? 'bg-green-50 text-green-700 nav-link-text-active'
              : 'nav-link-active'
            : isBayram
              ? 'text-gray-600 hover:bg-gray-50 hover:text-green-600'
              : 'nav-link'
      }`}
    >
      {Icon && (
        <Icon
          className={`w-3.5 h-3.5 flex-shrink-0 ${
            isHero
              ? isActive
                ? isBayram
                  ? 'text-green-200'
                  : 'text-amber-200'
                : isBayram
                  ? 'text-green-200/70'
                  : 'text-amber-200/70'
              : isActive
                ? isBayram
                  ? 'text-green-500 nav-link-icon-active'
                  : 'text-amber-500 nav-link-icon-active'
                : 'text-gray-400 nav-link-icon'
          }`}
        />
      )}
      <span>{children}</span>
    </Link>
  );
}
