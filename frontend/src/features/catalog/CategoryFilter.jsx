import React from 'react';
import { LayoutGroup, motion } from 'motion/react';

// Nama tampilan yang lebih pendek untuk chip; nilai filter tetap nama kategori asli.
const SHORT = {
  'Signature Coffee': 'Signature',
  'Coffee Based': 'Kopi',
  'Milky Based': 'Susu',
  'Tea Based': 'Teh',
  'Mixed Drink': 'Mix',
  'Mocktail Coffee': 'Mocktail',
  'Main Course': 'Makan berat',
  Appetizer: 'Pembuka',
  'Light Bites': 'Camilan',
  'Sweet Bites': 'Manis',
  Additional: 'Tambahan',
};

export default function CategoryFilter({ categories = [], selected = '', onSelect }) {
  const all = ['', ...categories];

  return (
    <LayoutGroup id="category-filter">
      <div
        role="group"
        aria-label="Filter kategori menu"
        className="no-scrollbar -mx-[var(--page-gutter)] flex gap-1 overflow-x-auto px-[var(--page-gutter)] py-1"
      >
        {all.map((category) => {
          const active = selected === category;
          return (
            <button
              key={category || 'all'}
              type="button"
              onClick={() => onSelect(category)}
              aria-pressed={active}
              title={category || 'Semua menu'}
              className={`relative min-h-11 shrink-0 rounded-full px-4 text-[0.95rem] font-medium transition-colors duration-300 ${
                active ? 'text-roast' : 'text-foam/70 hover:text-sand'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="category-pill"
                  className="absolute inset-0 rounded-full bg-sand"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                />
              )}
              <span className="relative">{category ? SHORT[category] || category : 'Semua'}</span>
            </button>
          );
        })}
      </div>
    </LayoutGroup>
  );
}
