import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import type { HeaderColorTheme, HeaderVariant } from '../Navigation/headerVariant';

interface SearchBarProps {
  compact?: boolean;
  variant?: HeaderVariant;
  colorTheme?: HeaderColorTheme;
}

export function SearchBar({ compact = false, variant = 'default', colorTheme = 'default' }: SearchBarProps) {
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const isHero = variant === 'hero';
  const isBayram = colorTheme === 'bayram';

  useEffect(() => {
    if (expanded && inputRef.current) {
      inputRef.current.focus();
    }
  }, [expanded]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      navigate(`/arama?q=${encodeURIComponent(query.trim())}`);
      setQuery('');
      setExpanded(false);
    }
  };

  if (compact) {
    return (
      <div className="relative flex-shrink-0">
        {expanded ? (
          <form
            onSubmit={handleSubmit}
            className="absolute right-0 top-1/2 z-20 flex -translate-y-1/2 items-center relative"
          >
            <input
              ref={inputRef}
              type="search"
              name="q"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ara"
              autoComplete="off"
              className={`w-[min(11rem,calc(100vw-5.5rem))] sm:w-44 pl-8 pr-8 py-1.5 text-sm rounded-full shadow-md focus:outline-none focus:ring-2 ${
                isBayram ? 'focus:ring-green-400/50 focus:border-green-400' : 'focus:ring-amber-400/50 focus:border-amber-400'
              } ${
                isHero
                  ? isBayram
                    ? 'bg-white/10 border border-green-200/30 text-white placeholder:text-green-200/60'
                    : 'bg-white/10 border border-amber-200/30 text-white placeholder:text-amber-200/60'
                  : 'theme-search-input bg-white border border-gray-200'
              }`}
            />
            <Search
              className={`absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 pointer-events-none ${
                isHero ? (isBayram ? 'text-green-200/70' : 'text-amber-200/70') : 'theme-search-icon'
              }`}
            />
            <button
              type="button"
              onClick={() => {
                setExpanded(false);
                setQuery('');
              }}
              className={`absolute right-2 top-1/2 -translate-y-1/2 p-0.5 ${
                isHero
                  ? isBayram
                    ? 'text-green-200/70 hover:text-green-50'
                    : 'text-amber-200/70 hover:text-amber-50'
                  : 'text-gray-400 hover:text-gray-600'
              }`}
              aria-label="Aramayı kapat"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setExpanded(true)}
            className={`p-2 rounded-full transition-colors ${
              isHero
                ? isBayram
                  ? 'text-green-100 hover:bg-white/10 hover:text-green-50'
                  : 'text-amber-100 hover:bg-white/10 hover:text-amber-50'
                : isBayram
                  ? 'text-gray-500 hover:bg-green-50 hover:text-green-600'
                  : 'text-gray-500 hover:bg-amber-50 hover:text-amber-600'
            }`}
            aria-label="Ara"
          >
            <Search className="w-4 h-4" />
          </button>
        )}
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="relative flex-shrink-0">
      <input
        type="search"
        name="q"
        id="hadis-arama-header"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Ara"
        autoComplete="off"
        className={`w-28 xl:w-40 pl-9 pr-3 py-1.5 text-xs xl:text-sm rounded-full focus:outline-none focus:ring-2 transition-all ${
          isBayram ? 'focus:ring-green-400/50 focus:border-green-400' : 'focus:ring-amber-400/50 focus:border-amber-400'
        } ${
          isHero
            ? isBayram
              ? 'bg-white/10 border border-green-200/30 text-white placeholder:text-green-200/60 focus:bg-white/15'
              : 'bg-white/10 border border-amber-200/30 text-white placeholder:text-amber-200/60 focus:bg-white/15'
            : 'theme-search-input border border-gray-200'
        }`}
      />
      <Search
        className={`absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 pointer-events-none ${
          isHero ? (isBayram ? 'text-green-200/70' : 'text-amber-200/70') : 'theme-search-icon'
        }`}
      />
    </form>
  );
}
