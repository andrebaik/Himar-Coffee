import React from 'react';
import { ArrowUpRight, Plus } from 'lucide-react';
import ImageWithFallback from '../../components/ImageWithFallback.jsx';
import { formatRupiah } from '../../lib/format.js';
import { getMenuImage } from '../../lib/media.js';

export default function MenuCard({ menu, onSelect, featured = false }) {
  const isAvailable = menu.is_available !== false;

  return (
    <article
      className={`group card card-hover relative flex flex-col overflow-hidden ${
        featured ? 'sm:col-span-2 lg:col-span-1' : ''
      } ${isAvailable ? '' : 'opacity-90'}`}
    >
      <button
        type="button"
        onClick={() => onSelect(menu)}
        className="relative block aspect-[4/3] w-full overflow-hidden text-left"
        aria-label={`Lihat detail ${menu.name}`}
      >
        <ImageWithFallback
          src={getMenuImage(menu)}
          alt={`Visual ${menu.name}`}
          aspectRatio="h-full w-full"
          fallbackLabel="Foto menu belum tersedia"
          className={`h-full w-full transition duration-700 ease-out group-hover:scale-[1.05] ${
            isAvailable ? '' : 'grayscale'
          }`}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-espresso/30 via-transparent to-transparent opacity-0 transition duration-300 group-hover:opacity-100" />

        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {menu.is_featured && <span className="badge badge-accent shadow-soft">Unggulan</span>}
          {menu.category === 'Signature Coffee' && (
            <span className="badge badge-dark">Signature</span>
          )}
        </div>

        {!isAvailable && (
          <span className="badge absolute right-3 top-3 bg-espresso/85 text-cream backdrop-blur">
            Habis
          </span>
        )}

        <span className="absolute bottom-3 right-3 flex h-9 w-9 translate-y-2 items-center justify-center rounded-full bg-surface/90 text-espresso opacity-0 shadow-soft backdrop-blur transition duration-300 group-hover:translate-y-0 group-hover:opacity-100">
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </span>
      </button>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-3">
          <span className="truncate text-[0.63rem] font-semibold uppercase tracking-[0.14em] text-sage">
            {menu.category}
          </span>
          <span className="shrink-0 rounded-full bg-cream-deep px-2.5 py-1 text-xs font-semibold text-espresso">
            {formatRupiah(menu.price)}
          </span>
        </div>

        <button type="button" onClick={() => onSelect(menu)} className="mt-2 text-left">
          <h3 className="font-display text-[1.45rem] leading-tight text-espresso transition group-hover:text-terracotta">
            {menu.name}
          </h3>
        </button>

        {menu.description && (
          <p className="mt-2 line-clamp-2 text-[0.82rem] leading-6 text-muted">
            {menu.description}
          </p>
        )}

        <div className="mt-auto flex items-center justify-between gap-3 pt-5">
          <span className="flex items-center gap-2 text-[0.7rem] font-medium text-muted">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isAvailable ? 'bg-sage' : 'bg-terracotta'
              }`}
              aria-hidden="true"
            />
            {isAvailable ? 'Tersedia' : 'Sedang habis'}
          </span>

          {isAvailable ? (
            <button
              type="button"
              onClick={() => onSelect(menu)}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-espresso text-cream transition hover:bg-terracotta"
              aria-label={`Tambah ${menu.name} ke pesanan`}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <span className="text-[0.7rem] font-medium text-muted">Cek lagi nanti</span>
          )}
        </div>
      </div>
    </article>
  );
}
