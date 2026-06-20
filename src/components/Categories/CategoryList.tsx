import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import type { Category } from '../../types/category';
import { categoryPath } from '../../services/categoryService';

interface CategoryListProps {
  categories: Category[];
  level?: number;
}

export function CategoryList({ categories, level = 0 }: CategoryListProps) {
  return (
    <div className={`space-y-2 ${level > 0 ? 'ml-6' : ''}`}>
      {categories.map((category) => (
        <div key={category.id} className="space-y-2">
          <Link
            to={categoryPath(category.slug)}
            className="flex items-center gap-2 p-3 rounded-lg hover:bg-amber-50 transition-colors"
          >
            <ChevronRight className="w-5 h-5 text-amber-600" />
            <span className="font-islamic text-gray-900">{category.name}</span>
          </Link>
          {category.children && category.children.length > 0 && (
            <CategoryList categories={category.children} level={level + 1} />
          )}
        </div>
      ))}
    </div>
  );
}