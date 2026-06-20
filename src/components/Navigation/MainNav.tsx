import React from 'react';
import { NavLink } from './NavLink';
import { navigationItems } from './navigationItems';

export function MainNav() {
  return (
    <nav className="flex items-center space-x-4">
      {navigationItems.map((item) => (
        <NavLink key={item.name} href={item.href}>
          {item.name}
        </NavLink>
      ))}
    </nav>
  );
}