import React from 'react';

export default function CategoryFilter({ categories = [], selected = '', onSelect }) {
  const allCategories = ['', ...categories];

  return (
    <div
      className="craft-category-filter page-shop-categories-filter"
      aria-label="Filter kategori menu"
      role="group"
    >
      {allCategories.map((category) => {
        const isActive = selected === category;
        return (
          <button
            key={category || 'all'}
            type="button"
            onClick={() => onSelect(category)}
            className={`craft-category-pill ${isActive ? 'is-active active' : ''}`}
            aria-pressed={isActive}
          >
            {category || 'Semua menu'}
          </button>
        );
      })}
    </div>
  );
}
