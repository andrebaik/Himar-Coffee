import React from 'react';
import { LayoutGrid } from 'lucide-react';

export default function CategoryFilter({ categories = [], selected = '', onSelect }) {
  const allCategories = ['', ...categories];

  return (
    <div
      className="no-scrollbar -mx-1 flex items-center gap-2 overflow-x-auto px-1 pb-1 sm:flex-wrap sm:overflow-visible"
      aria-label="Filter kategori menu"
    >
      {allCategories.map((category) => {
        const isActive = selected === category;
        return (
          <button
            key={category || 'all'}
            type="button"
            onClick={() => onSelect(category)}
            className={`chip shrink-0 ${isActive ? 'chip-active' : ''}`}
            aria-pressed={isActive}
          >
            {category === '' && <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />}
            {category || 'Semua menu'}
          </button>
        );
      })}
    </div>
  );
}
