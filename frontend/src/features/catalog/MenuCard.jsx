import React from 'react';
import { Plus } from 'lucide-react';
import ImageWithFallback from '../../components/ImageWithFallback.jsx';
import { formatRupiah } from '../../lib/format.js';
import { getMenuImage } from '../../lib/media.js';
import HimarEmblem from '../../components/fx/HimarEmblem.jsx';

export default function MenuCard({ menu, onSelect, badge }) {
  const isAvailable = menu.is_available !== false;
  const isSignature = menu.category === 'Signature Coffee';
  const label = badge ?? (isSignature ? 'Signature' : null);
  const select = () => isAvailable && onSelect(menu);

  return (
    <article className={`group relative flex flex-col ${isAvailable ? '' : 'opacity-50'}`}>
      <div className="relative overflow-hidden rounded-[var(--radius-card)]">
        {getMenuImage(menu) ? (
          <ImageWithFallback
            tone="night"
            src={getMenuImage(menu)}
            alt=""
            aspectRatio="aspect-[4/5]"
            fallbackLabel={menu.name}
            className="transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-[1.04]"
          />
        ) : (
          // Belum ada foto: emblem samar, bukan ikon generik
          <div className="flex aspect-[4/5] items-center justify-center bg-crema" aria-hidden="true">
            <HimarEmblem title="" className="w-1/2 text-sand/[0.12] transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-[1.06]" />
          </div>
        )}
        {label && (
          <span className="absolute left-3 top-3 rounded-full bg-roast/80 px-3 py-1 text-xs font-medium text-facet backdrop-blur-md">
            {label}
          </span>
        )}
        {!isAvailable && (
          <span className="absolute inset-x-3 bottom-3 rounded-full bg-roast/85 py-2 text-center text-sm text-husk backdrop-blur-md">
            Sedang habis
          </span>
        )}
        {isAvailable && (
          <span
            aria-hidden="true"
            className="absolute bottom-3 right-3 inline-flex h-11 w-11 items-center justify-center rounded-full bg-sand text-roast transition-transform duration-300 ease-[var(--ease-spring)] group-hover:scale-110"
          >
            <Plus className="h-5 w-5" />
          </span>
        )}
      </div>

      <div className="mt-4 flex flex-col gap-1 min-[400px]:flex-row min-[400px]:items-start min-[400px]:justify-between min-[400px]:gap-3">
        <h3 className="min-w-0 break-words text-[1.05rem] font-semibold leading-snug text-foam [font-stretch:108%]">
          {/* Seluruh kartu bisa diklik lewat pseudo-element tombol ini */}
          <button
            type="button"
            onClick={select}
            disabled={!isAvailable}
            className="text-left after:absolute after:inset-0 after:rounded-[var(--radius-card)] disabled:cursor-default"
            aria-label={isAvailable ? `Pilih ${menu.name}, ${formatRupiah(menu.price)}` : `${menu.name}, sedang habis`}
          >
            {menu.name}
          </button>
        </h3>
        <span className="shrink-0 text-sm tabular-nums text-sand min-[400px]:pt-0.5">{formatRupiah(menu.price)}</span>
      </div>
      {menu.description && <p className="mt-1.5 line-clamp-2 text-sm leading-6 text-husk">{menu.description}</p>}
    </article>
  );
}
