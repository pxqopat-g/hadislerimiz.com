import React, { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Category } from '../../types/category';
import { categoryPath } from '../../services/categoryService';

interface CategoryAccordionItemProps {
  category: Category;
  level?: number;
}

function CategoryAccordionItem({ category, level = 0 }: CategoryAccordionItemProps) {
  const [isOpen, setIsOpen] = useState(false);
  const hasChildren = category.children && category.children.length > 0;

  return (
    <div className="border-b border-amber-100 last:border-b-0">
      <div 
        className={`flex items-center gap-2 p-3 ${hasChildren ? 'cursor-pointer hover:bg-amber-50' : 'hover:bg-amber-50'}`}
        onClick={() => hasChildren && setIsOpen(!isOpen)}
      >
        {hasChildren ? (
          <div className="flex items-center gap-2">
            {isOpen ? (
              <ChevronDown className="w-5 h-5 text-amber-600" />
            ) : (
              <ChevronRight className="w-5 h-5 text-amber-600" />
            )}
            <span className="font-islamic text-gray-900">{category.name}</span>
          </div>
        ) : (
          <Link
            to={categoryPath(category.slug)}
            className="flex items-center gap-2 w-full"
          >
            <div className="w-5" /> {/* Spacing for alignment */}
            <span className="font-islamic text-gray-900">{category.name}</span>
          </Link>
        )}
      </div>
      
      {hasChildren && isOpen && (
        <div className="ml-6 border-l border-amber-200">
          {category.children.map((child) => (
            <CategoryAccordionItem 
              key={child.id} 
              category={child}
              level={level + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}

interface CategoryAccordionProps {
  categories: Category[];
}

export function CategoryAccordion({ categories }: CategoryAccordionProps) {
  return (
    <div className="divide-y divide-amber-100">
      {categories.map((category) => (
        <CategoryAccordionItem key={category.id} category={category} />
      ))}
    </div>
  );
}