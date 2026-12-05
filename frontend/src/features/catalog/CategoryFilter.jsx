import React from 'react';

export default function CategoryFilter({ categories = [], selected = '', onSelect }) {
  const allCategories = ['', ...categories];

  return (
    <div
      className="flex flex-wrap items-center gap-2"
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
            className={`inline-flex min-h-10 items-center border px-4 py-2 text-[0.68rem] font-bold uppercase tracking-[0.14em] transition-all duration-300 ease-[var(--ease-out-quart)] active:scale-[0.96] ${
              isActive
                ? 'border-[#1a110c] bg-[#1a110c] text-[#fbf7f0] shadow-[0_8px_20px_rgba(26,17,12,0.14)]'
                : 'border-[#d3c3ad] bg-[#fbf7f0] text-[#594d44] hover:-translate-y-0.5 hover:border-[#1a110c] hover:text-[#1a110c]'
            }`}
            aria-pressed={isActive}
          >
            {category || 'Semua menu'}
          </button>
        );
      })}
    </div>
  );
}
