import React from 'react';
import { formatRupiah } from '../../../lib/format.js';
import { formatOrderTime, getNextAction, getRowBadge, getShortTypeLabel, getTypeIcon } from './orderHelpers.js';

// Satu baris pesanan. Seluruh baris membuka panel detail; tombol aksi berdiri di atasnya.
export default function OrderRow({ order, busy, onOpen, onAdvance }) {
  const action = getNextAction(order);
  const badge = getRowBadge(order);
  const TypeIcon = getTypeIcon(order.fulfillment_type);
  const itemCount = Array.isArray(order.items) ? order.items.reduce((n, it) => n + (Number(it.quantity) || 0), 0) : 0;
  const time = formatOrderTime(order.created_at);
  const typeLabel = getShortTypeLabel(order);
  const muted = order.status !== 'paid' || order.fulfillment_status === 'completed';

  return (
    <li
      data-order-row={order.order_code}
      className="relative flex items-center gap-3 border-b border-line px-3 py-2.5 transition-colors hover:bg-crema-high/40 md:grid md:grid-cols-[8.5rem_minmax(0,1fr)_7rem_7.5rem_9rem] md:gap-4 md:px-4"
    >
      <button
        type="button"
        data-row-open
        onClick={() => onOpen(order)}
        className="absolute inset-0 rounded-sm focus-visible:outline-offset-[-2px]"
        aria-label={`Buka detail ${order.order_code}, ${order.customer_name}`}
      />

      {/* HP: dua baris teks */}
      <div className="pointer-events-none min-w-0 flex-1 md:hidden">
        <div className="flex items-center gap-2">
          <p className={`min-w-0 truncate font-semibold ${muted ? 'text-husk' : 'text-foam'}`}>{order.customer_name}</p>
          <span className={`adm-badge shrink-0 ${badge.className}`}>{badge.label}</span>
        </div>
        <p className="mt-0.5 truncate text-xs tabular-nums text-husk">
          {time} · {typeLabel} · {itemCount} item · <span className="text-foam">{formatRupiah(order.total)}</span>
        </p>
      </div>

      {/* Desktop: kolom */}
      <div className="pointer-events-none hidden min-w-0 md:block">
        <p className={`truncate text-sm font-semibold tabular-nums ${muted ? 'text-husk' : 'text-foam'}`}>{order.order_code}</p>
        <p className="text-xs tabular-nums text-husk">{time}</p>
      </div>
      <div className="pointer-events-none hidden min-w-0 md:block">
        <p className={`truncate text-sm ${muted ? 'text-husk' : 'text-foam'}`} title={order.customer_name}>{order.customer_name}</p>
        <p className="flex items-center gap-1.5 text-xs text-husk">
          <TypeIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {typeLabel}
        </p>
      </div>
      <div className="pointer-events-none hidden text-right md:block">
        <p className="text-sm font-semibold tabular-nums text-foam">{formatRupiah(order.total)}</p>
        <p className="text-xs tabular-nums text-husk">{itemCount} item</p>
      </div>
      <div className="pointer-events-none hidden md:block">
        <span className={`adm-badge ${badge.className}`}>{badge.label}</span>
      </div>

      <div className="relative z-10 flex shrink-0 justify-end">
        {action && (
          <button
            type="button"
            data-row-action
            disabled={busy}
            onClick={() => onAdvance(order, action.next)}
            className="adm-btn min-w-[6.5rem]"
          >
            {busy ? 'Menyimpan...' : action.label}
          </button>
        )}
      </div>
    </li>
  );
}
