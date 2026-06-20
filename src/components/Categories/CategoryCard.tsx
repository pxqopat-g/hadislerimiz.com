import React from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, ChevronRight } from 'lucide-react';
import type { Category } from '../../types/category';
import { categoryPath } from '../../services/categoryService';

interface CategoryCardProps {
  category: Category;
  hadithCount?: number;
}

export function CategoryCard({ category, hadithCount }: CategoryCardProps) {
  return (
    <Link
      to={categoryPath(category.slug)}
      className="group relative bg-white rounded-xl border border-amber-100 p-5 hover:border-amber-300 hover:shadow-md transition-all duration-200 flex flex-col gap-3"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="w-10 h-10 rounded-lg bg-amber-50 flex items-center justify-center flex-shrink-0 group-hover:bg-amber-100 transition-colors">
          <BookOpen className="w-5 h-5 text-amber-600" />
        </div>
        <ChevronRight className="w-4 h-4 text-amber-300 group-hover:text-amber-500 group-hover:translate-x-0.5 transition-all mt-1 flex-shrink-0" />
      </div>

      <div className="flex-1">
        <h3 className="font-islamic text-gray-800 text-sm leading-snug group-hover:text-amber-700 transition-colors line-clamp-3">
          {category.name}
        </h3>
      </div>

      {hadithCount !== undefined && (
        <div className="mt-auto">
          <span className={`inline-flex items-center text-xs font-medium px-2 py-0.5 rounded-full ${
            hadithCount > 0
              ? 'bg-amber-50 text-amber-700'
              : 'bg-gray-50 text-gray-400'
          }`}>
            {hadithCount > 0 ? `${hadithCount} hadis` : 'Hadis yok'}
          </span>
        </div>
      )}
    </Link>
  );
}

export function CategoryCardSkeleton() {
  return (
    <div className="bg-white rounded-xl border border-amber-100 p-5 flex flex-col gap-3 animate-pulse">
      <div className="flex items-start justify-between">
        <div className="w-10 h-10 rounded-lg bg-amber-50" />
        <div className="w-4 h-4 rounded bg-amber-50 mt-1" />
      </div>
      <div className="flex-1 space-y-2">
        <div className="h-3 bg-amber-50 rounded w-full" />
        <div className="h-3 bg-amber-50 rounded w-3/4" />
      </div>
      <div className="h-5 bg-amber-50 rounded w-16" />
    </div>
  );
}
