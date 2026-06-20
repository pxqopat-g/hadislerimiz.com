import React from 'react';

interface PageHeaderProps {
  title: string;
  subtitle?: React.ReactNode;
  align?: 'left' | 'center';
  className?: string;
  decorated?: boolean;
}

export function PageHeader({ title, subtitle, align = 'center', className = '', decorated = false }: PageHeaderProps) {
  const alignClass = align === 'center' ? 'text-center items-center' : 'text-left items-start';

  return (
    <header className={`page-header-gap mb-8 ${className}`}>
      <div className={`flex flex-col ${alignClass}`}>
        {decorated && (
          <span className="text-amber-500/80 text-lg mb-2 select-none" aria-hidden="true">
            ۞
          </span>
        )}
        <h1 className="text-3xl font-islamic font-bold text-gray-900">{title}</h1>
        <div
          className={`mt-3 h-0.5 w-16 rounded-full bg-gradient-to-r from-amber-500 to-amber-300 ${
            align === 'center' ? 'mx-auto' : ''
          }`}
        />
        {subtitle && (
          <p className={`mt-3 text-gray-500 text-sm md:text-base ${align === 'center' ? 'mx-auto' : ''}`}>
            {subtitle}
          </p>
        )}
      </div>
    </header>
  );
}
