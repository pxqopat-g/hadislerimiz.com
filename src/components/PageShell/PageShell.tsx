import React from 'react';

type PageShellVariant = 'default' | 'wide' | 'narrow';

const widthClass: Record<PageShellVariant, string> = {
  default: 'max-w-5xl',
  wide: 'max-w-7xl',
  narrow: 'max-w-md',
};

interface PageShellProps {
  children: React.ReactNode;
  variant?: PageShellVariant;
  className?: string;
  as?: 'div' | 'main';
}

export function PageShell({
  children,
  variant = 'default',
  className = '',
  as: Tag = 'main',
}: PageShellProps) {
  return (
    <Tag className={`page-inner ${widthClass[variant]} mx-auto px-4 sm:px-6 lg:px-8 pb-16 ${className}`}>
      {children}
    </Tag>
  );
}
