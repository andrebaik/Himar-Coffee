import React from 'react';
import { Plus } from 'lucide-react';
import { formatRupiah } from '../../lib/format.js';
import { getMenuImage } from '../../lib/media.js';
import HimarEmblem from '../../components/fx/HimarEmblem.jsx';

// Satu baris papan menu: foto kecil, nama, garis titik sampai harga, deskripsi satu baris.
export default function MenuRow({ menu, onSelect, size = 'md' }) {
  const lg = size === 'lg';
  const isAvailable = menu.is_available !== false;
  const img = getMenuImage(menu);

  return (
    <li className={`border-b border-line ${isAvailable ? '' : 'opacity-50'}`}>
      <button
        type="button"
        onClick={() => isAvailable && onSelect(menu)}
        disabled={!isAvailable}
        aria-label={isAvailable ? `Pilih ${menu.name}, ${formatRupiah(menu.price)}` : `${menu.name}, sedang habis`}
        className="group flex w-full items-center gap-4 py-4 text-left disabled:cursor-default"
      >
        <span className={`relative shrink-0 overflow-hidden rounded-xl bg-crema ${lg ? 'h-20 w-20 md:h-24 md:w-24' : 'h-16 w-16 md:h-[4.5rem] md:w-[4.5rem]'}`} aria-hidden="true">
          {img ? (
            <img
              src={img}
              alt=""
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-110 motion-reduce:transition-none"
            />
          ) : (
            <HimarEmblem title="" className="absolute inset-0 m-auto w-1/2 text-sand/15" />
          )}
        </span>

        <span className="min-w-0 flex-1">
          <span className="flex items-baseline gap-3">
            <span className="text-[1.05rem] font-semibold leading-snug text-foam transition-colors group-hover:text-sand [font-stretch:108%]">
              {menu.name}
            </span>
            <span aria-hidden="true" className="mb-1 hidden min-w-6 flex-1 border-b border-dotted border-line-strong sm:block" />
            <span className="ml-auto shrink-0 tabular-nums text-sand">
              {isAvailable ? formatRupiah(menu.price) : 'Habis'}
            </span>
          </span>
          {menu.description && <span className={`mt-1 text-sm text-husk ${lg ? 'line-clamp-2 leading-6' : 'line-clamp-1'}`}>{menu.description}</span>}
        </span>

        {isAvailable && (
          <span
            aria-hidden="true"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line-strong text-sand transition-colors duration-300 group-hover:border-sand group-hover:bg-sand group-hover:text-roast"
          >
            <Plus className="h-4 w-4" />
          </span>
        )}
      </button>
    </li>
  );
}
