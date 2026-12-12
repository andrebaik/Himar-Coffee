import React from 'react';
import { Plus } from 'lucide-react';
import { formatRupiah } from '../../lib/format.js';
import { getMenuImage } from '../../lib/media.js';

// Gaya galeri: menu berfoto jadi ubin pasir (foto dilebur ke warna pasir),
// menu tanpa foto jadi ubin tipografi di atas crema. Dipakai dalam tata letak masonry.
export default function MenuTile({ menu, onSelect }) {
  const isAvailable = menu.is_available !== false;
  const img = getMenuImage(menu);
  const price = isAvailable ? formatRupiah(menu.price) : 'Habis';
  const label = isAvailable ? `Pilih ${menu.name}, ${formatRupiah(menu.price)}` : `${menu.name}, sedang habis`;

  const plus = (tone) =>
    isAvailable && (
      <span
        aria-hidden="true"
        className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-transform duration-300 group-hover:scale-110 ${tone}`}
      >
        <Plus className="h-4 w-4" />
      </span>
    );

  return (
    <li className={`mb-4 break-inside-avoid md:mb-6 ${isAvailable ? '' : 'opacity-50'}`}>
      <button
        type="button"
        onClick={() => isAvailable && onSelect(menu)}
        disabled={!isAvailable}
        aria-label={label}
        className={`group block w-full overflow-hidden rounded-[var(--radius-card)] text-left disabled:cursor-default ${
          img ? 'bg-sand text-roast' : 'bg-crema text-foam'
        }`}
      >
        {img ? (
          <>
            <span className="block overflow-hidden">
              <img
                src={img}
                alt=""
                loading="lazy"
                className="aspect-square w-full object-cover mix-blend-multiply transition-transform duration-700 ease-out group-hover:scale-[1.05] motion-reduce:transition-none"
              />
            </span>
            <span className="flex items-end justify-between gap-3 p-4 md:p-5">
              <span className="min-w-0">
                <span className="headline block text-lg leading-snug [color:inherit] md:text-xl">{menu.name}</span>
                <span className="mt-1 block tabular-nums text-roast/70">{price}</span>
              </span>
              {plus('bg-roast text-sand')}
            </span>
          </>
        ) : (
          <span className="flex min-h-[13rem] flex-col justify-between gap-6 p-5 md:min-h-[15rem] md:p-6">
            <span>
              <span className="headline block text-[clamp(1.5rem,2.6vw,2.1rem)] leading-[1.05] text-sand">{menu.name}</span>
              {menu.description && <span className="mt-3 line-clamp-3 text-sm leading-6 text-husk">{menu.description}</span>}
            </span>
            <span className="flex items-end justify-between gap-3">
              <span className="tabular-nums text-sand">{price}</span>
              {plus('bg-sand text-roast')}
            </span>
          </span>
        )}
      </button>
    </li>
  );
}
