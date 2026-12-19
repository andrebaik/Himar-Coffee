import React from 'react';
import { StickyNote } from 'lucide-react';
import { formatRupiah } from '../../../lib/format.js';
import { getKasirAction, getKasirTag } from '../orderLabels.js';

// Tiket dapur: waktu tunggu jadi sinyal utama. ≥ LATE_MIN angka berwarna bara,
// ≥ VERY_LATE_MIN tiket diberi garis kiri bara supaya terlihat dari jarak tablet.
export const LATE_MIN = 10;
export const VERY_LATE_MIN = 20;

const formatWait = (minutes) => (minutes < 1 ? 'baru' : `${minutes} mnt`);

export default function KasirOrderCard({ order, isNew, isBusy, waitMinutes, onAdvance }) {
  const action = getKasirAction(order);
  const items = Array.isArray(order.items) ? order.items : [];
  const late = waitMinutes >= LATE_MIN;
  const veryLate = waitMinutes >= VERY_LATE_MIN;
  const tag = getKasirTag(order);
  const showName = order.fulfillment_type !== 'dine_in' || order.customer_name !== tag;

  return (
    <article
      data-new={isNew ? 'true' : undefined}
      data-order-code={order.order_code}
      data-kasir-card
      className={`min-w-0 rounded-[10px] border bg-crema transition-shadow duration-700 motion-reduce:transition-none ${
        veryLate ? 'border-line border-l-[3px] border-l-[var(--adm-late-line,var(--color-bara))]' : 'border-line'
      } ${isNew ? 'shadow-[0_0_0_2px_var(--color-facet)]' : 'shadow-[var(--adm-card-shadow,none)]'}`}
    >
      <header className="flex items-baseline justify-between gap-3 px-4 pt-3.5">
        <div className="flex min-w-0 items-baseline gap-2">
          <span className="min-w-0 break-words text-lg font-bold leading-tight text-sand">{tag}</span>
          {isNew && <span className="shrink-0 text-xs font-semibold text-facet">Baru</span>}
        </div>
        <span
          data-wait
          aria-label={waitMinutes < 1 ? 'Baru saja dibayar' : `Menunggu ${waitMinutes} menit`}
          className={`shrink-0 text-lg font-semibold leading-tight tabular-nums ${late ? 'text-bara' : 'text-husk'}`}
        >
          {formatWait(waitMinutes)}
        </span>
      </header>

      {showName && (
        <p className="truncate px-4 pt-0.5 text-[0.9375rem] text-husk" title={order.customer_name}>
          {order.customer_name}
        </p>
      )}

      <ul className="mt-2.5 space-y-1 border-t border-line px-4 py-3 text-[0.9375rem] leading-snug">
        {items.map((item, idx) => (
          <li key={`${order.id}-${idx}`} className="flex gap-2.5">
            <span className="w-7 shrink-0 text-right font-bold tabular-nums text-sand">{item.quantity}×</span>
            <span className="min-w-0 break-words text-foam">
              {item.name}
              {item.variant ? <span className="text-husk"> · {item.variant}</span> : null}
            </span>
          </li>
        ))}
      </ul>

      {order.note && (
        <p className="mx-4 mb-3 flex items-start gap-2 rounded-md bg-bara/15 px-3 py-2 text-sm leading-snug text-foam">
          <StickyNote className="mt-0.5 h-4 w-4 shrink-0 text-bara" aria-hidden="true" />
          <span className="min-w-0 break-words">{order.note}</span>
        </p>
      )}

      <div className="flex items-center gap-3 border-t border-line px-4 py-3">
        <div className="min-w-0 flex-1 leading-tight">
          <p className="text-sm font-semibold tabular-nums text-foam">{formatRupiah(order.total)}</p>
          <p className="mt-0.5 text-xs tabular-nums text-husk">{order.order_code}</p>
        </div>
        {action && (
          <button
            type="button"
            disabled={isBusy}
            onClick={() => onAdvance(order, action.next)}
            className="adm-btn-primary min-h-11 shrink-0 px-3.5"
          >
            {isBusy ? 'Menyimpan...' : action.label}
          </button>
        )}
      </div>
    </article>
  );
}
