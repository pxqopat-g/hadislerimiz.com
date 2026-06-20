import React from 'react';

interface PageDecorProps {
  children: React.ReactNode;
  className?: string;
}

export function PageDecor({ children, className = '' }: PageDecorProps) {
  return (
    <div className={`relative ${className}`}>
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl"
        aria-hidden="true"
      >
        <div className="absolute -top-8 left-1/2 -translate-x-1/2 w-48 h-px bg-gradient-to-r from-transparent via-amber-400/40 to-transparent" />
        <div className="absolute top-4 right-4 text-amber-500/10 text-4xl font-islamic select-none">
          ۞
        </div>
        <div className="absolute bottom-4 left-4 text-amber-500/10 text-3xl select-none" aria-hidden="true">
          ✦
        </div>
      </div>
      <div className="relative">{children}</div>
    </div>
  );
}
