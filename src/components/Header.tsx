import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Logo } from './Logo';
import { DesktopNav } from './Navigation/DesktopNav';
import { MobileNav } from './Navigation/MobileNav';
import { NavMenuDropdown } from './Navigation/NavMenuDropdown';
import { UserMenu } from './Navigation/UserMenu';
import { SearchBar } from './Search/SearchBar';
import { siteConfig } from '../constants/siteConfig';
import { useHeaderScroll } from '../hooks/useHeaderScroll';
import { useTodayReligiousEvents } from '../hooks/useTodayReligiousEvents';
import { useAccessibility } from './Accessibility/AccessibilityProvider';
import type { HeaderColorTheme, HeaderVariant } from './Navigation/headerVariant';

export function Header() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const isScrolled = useHeaderScroll();
  const location = useLocation();
  const { isBayramDay } = useTodayReligiousEvents();
  const { settings } = useAccessibility();
  const isIslamicTheme = settings.siteTheme === 'islamic';

  const colorTheme: HeaderColorTheme = isIslamicTheme || isBayramDay ? 'bayram' : 'default';
  const isHome = location.pathname === '/';
  const variant: HeaderVariant = isScrolled ? 'compact' : isHome ? 'hero' : 'default';
  const isCompact = variant === 'compact';
  const isHero = variant === 'hero';
  const isExpanded = !isCompact;
  const isBayram = colorTheme === 'bayram';

  const headerClass = isHome
    ? variant === 'hero'
      ? 'bg-transparent shadow-none'
      : isBayram
        ? 'bg-white/95 backdrop-blur-sm shadow-sm'
        : 'bg-white/95 backdrop-blur-sm shadow-sm'
    : isBayram
      ? 'bg-white/95 backdrop-blur-sm shadow-sm border-b border-green-100'
      : 'bg-white/95 backdrop-blur-sm shadow-sm border-b border-amber-100';

  const logoClass = isExpanded ? 'w-9 h-9 md:w-10 md:h-10' : 'w-6 h-6 md:w-7 md:h-7';

  const titleClass = isExpanded
    ? isHero
      ? isBayram
        ? 'text-xl xl:text-[1.65rem] group-hover:text-green-200'
        : 'text-xl xl:text-[1.65rem] group-hover:text-amber-200'
      : isBayram
        ? 'text-xl xl:text-[1.65rem] group-hover:text-green-700'
        : 'text-xl xl:text-[1.65rem] group-hover:text-amber-700'
    : isBayram
      ? 'text-lg xl:text-xl group-hover:text-green-700'
      : 'text-lg xl:text-xl group-hover:text-amber-700';

  const titleColorClass = isIslamicTheme
    ? isHero
      ? 'site-title-gold'
      : 'site-title-gold site-title-gold--on-light'
    : isHero
      ? isBayram
        ? 'text-green-50 drop-shadow-[0_1px_8px_rgba(0,0,0,0.35)]'
        : 'text-amber-50 drop-shadow-[0_1px_8px_rgba(0,0,0,0.35)]'
      : 'text-gray-900';

  const shimmerLineClass = `h-px pointer-events-none header-shimmer-line ${
    isBayram && !isIslamicTheme ? 'header-shimmer-line-bayram' : ''
  }`;

  return (
    <header
      className={`fixed w-full top-0 z-50 transition-all duration-300 ease-out ${headerClass}`}
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="h-14 flex items-center justify-between gap-2 sm:gap-4 min-w-0">
          <Link to="/" className="flex items-center gap-2 sm:gap-2.5 group min-w-0 flex-shrink-0">
            <Logo className={`flex-shrink-0 block transition-all duration-300 ${logoClass}`} />
            <h1
              className={`font-islamic leading-snug py-px whitespace-nowrap transition-all duration-300 ${titleClass} ${titleColorClass}`}
            >
              {siteConfig.name}
            </h1>
          </Link>

          <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0">
            <div
              className={`flex-shrink-0 ${
                isCompact ? 'hidden md:block' : 'hidden md:block min-[1100px]:hidden'
              }`}
            >
              <NavMenuDropdown variant={variant} colorTheme={colorTheme} />
            </div>
            <div className="hidden md:block">
              <SearchBar variant={variant} colorTheme={colorTheme} />
            </div>
            <div className="md:hidden">
              <SearchBar compact variant={variant} colorTheme={colorTheme} />
            </div>
            <div className="hidden md:block">
              <UserMenu variant={variant} colorTheme={colorTheme} />
            </div>
            <MobileNav
              isOpen={isMobileMenuOpen}
              setIsOpen={setIsMobileMenuOpen}
              variant={variant}
              colorTheme={colorTheme}
            />
          </div>
        </div>

        {isExpanded && (
          <div className={`hidden min-[1100px]:block ${shimmerLineClass}`} aria-hidden="true" />
        )}

        <div
          className={`hidden min-[1100px]:block overflow-hidden transition-[max-height,opacity,padding] duration-300 ease-out ${
            isExpanded
              ? 'max-h-16 opacity-100 py-2 border-transparent'
              : 'max-h-0 opacity-0 py-0 border-transparent'
          }`}
        >
          <DesktopNav variant={variant} colorTheme={colorTheme} />
        </div>
      </div>

      {isHome && (
        <div className={`absolute bottom-0 left-0 right-0 ${shimmerLineClass}`} aria-hidden="true" />
      )}
    </header>
  );
}
