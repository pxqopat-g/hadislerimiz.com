import React from 'react';
import { NavLink } from './NavLink';
import { navigationItems } from './navigationItems';
import type { HeaderColorTheme, HeaderVariant } from './headerVariant';

interface DesktopNavProps {
  variant?: HeaderVariant;
  colorTheme?: HeaderColorTheme;
}

export function DesktopNav({ variant = 'default', colorTheme = 'default' }: DesktopNavProps) {
  return (
    <nav className="flex items-center justify-between w-full gap-x-0.5 gap-y-1">
      {navigationItems.map((item) => (
        <NavLink key={item.name} href={item.href} icon={item.icon} variant={variant} colorTheme={colorTheme}>
          {item.name}
        </NavLink>
      ))}
    </nav>
  );
}
