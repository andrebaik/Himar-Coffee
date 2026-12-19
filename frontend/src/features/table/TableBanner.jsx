import React from 'react';
import { UtensilsCrossed } from 'lucide-react';
import { useTableSession } from './TableSessionContext.jsx';

export default function TableBanner() {
  const { table, clearTable } = useTableSession();
  if (!table) return null;

  return (
    <div className="border-b border-line bg-crema">
      <div className="wrap flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2 text-sm">
        <p className="flex items-center gap-2 font-semibold text-foam">
          <UtensilsCrossed className="h-4 w-4 shrink-0 text-sand" aria-hidden="true" />
          Makan di tempat, Meja {table.number}
        </p>
        <button type="button" onClick={clearTable} className="min-h-9 text-husk underline underline-offset-4 hover:text-sand">
          Keluar dari mode meja
        </button>
      </div>
    </div>
  );
}
