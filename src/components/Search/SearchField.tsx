import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';

interface SearchFieldProps {
  initialQuery?: string;
  className?: string;
}

export function SearchField({ initialQuery = '', className = '' }: SearchFieldProps) {
  const [query, setQuery] = useState(initialQuery);
  const navigate = useNavigate();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      navigate(`/arama?q=${encodeURIComponent(query.trim())}`);
    }
  };

  return (
    <form onSubmit={handleSubmit} className={`relative ${className}`}>
      <input
        type="search"
        name="q"
        id="hadis-arama"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Ara"
        autoComplete="off"
        className="w-full pl-12 pr-4 py-3 text-lg bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
      />
      <Search className="absolute left-4 top-4 h-5 w-5 text-gray-400" />
      <button
        type="submit"
        className="absolute right-3 top-2 px-4 py-2 bg-amber-600 text-white rounded-md hover:bg-amber-700 transition-colors"
      >
        Ara
      </button>
    </form>
  );
}