import React from 'react';
import ImageWithFallback from '../../components/ImageWithFallback.jsx';
import { formatRupiah } from '../../lib/format.js';
import { getMenuImage } from '../../lib/media.js';
import { Plus } from 'lucide-react';

export default function MenuCard({ menu, onSelect }) {
  const isAvailable = menu.is_available !== false;
  const isSignature = menu.category === 'Signature Coffee';

  return (
    <article className={`group flex flex-col ${isAvailable ? '' : 'opacity-55'}`}>
      <div
        onClick={() => isAvailable && onSelect(menu)}
        className={`image-frame aspect-[4/5] bg-[#e6dac6] ${isAvailable ? 'cursor-pointer' : ''}`}
      >
        <ImageWithFallback
          src={getMenuImage(menu)}
          alt={`Foto ${menu.name}`}
          aspectRatio="h-full w-full"
          fallbackLabel="Foto menu belum tersedia"
          className="h-full transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-[1.06]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#1a110c]/45 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100"
        />

        {menu.is_featured && (
          <span className="absolute left-0 top-4 bg-[#b5451d] px-3 py-1 text-[0.6rem] font-bold uppercase tracking-[0.18em] text-[#fbf7f0]">
            Unggulan
          </span>
        )}
        {!menu.is_featured && isSignature && (
          <span className="absolute left-0 top-4 bg-[#1a110c] px-3 py-1 text-[0.6rem] font-bold uppercase tracking-[0.18em] text-[#fbf7f0]">
            Signature 2×
          </span>
        )}
        {!isAvailable && (
          <span className="absolute right-0 top-4 bg-[#1a110c] px-3 py-1 text-[0.6rem] font-bold uppercase tracking-[0.18em] text-[#fbf7f0]">
            Habis
          </span>
        )}

        {isAvailable && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelect(menu);
            }}
            className="absolute bottom-4 right-4 inline-flex h-11 w-11 items-center justify-center bg-[#fbf7f0] text-[#1a110c] shadow-sm transition-all duration-300 ease-[var(--ease-spring)] group-hover:scale-105 group-hover:bg-[#b5451d] group-hover:text-[#fbf7f0] active:scale-95"
            aria-label={`Tambah ${menu.name} ke pesanan`}
          >
            <Plus className="h-4 w-4 transition-transform duration-300 group-hover:rotate-90" aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="mt-5 flex items-baseline justify-between gap-4 border-b border-[#d3c3ad] pb-4">
        <div className="min-w-0">
          <p className="text-[0.62rem] font-bold uppercase tracking-[0.18em] text-[#38533b]">
            {menu.category}
          </p>
          <button
            type="button"
            disabled={!isAvailable}
            onClick={() => isAvailable && onSelect(menu)}
            className="mt-1.5 text-left font-serif text-2xl font-medium leading-tight text-[#1a110c] transition hover:text-[#b5451d] disabled:cursor-default disabled:hover:text-[#1a110c]"
          >
            {menu.name}
          </button>
        </div>
        <span className="shrink-0 font-serif text-lg font-medium text-[#b5451d]">
          {formatRupiah(menu.price)}
        </span>
      </div>

      {menu.description && (
        <p className="mt-3 line-clamp-2 text-sm leading-6 text-[#594d44]">
          {menu.description}
        </p>
      )}
    </article>
  );
}
