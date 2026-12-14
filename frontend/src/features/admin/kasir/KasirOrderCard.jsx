import React from 'react';
import { StickyNote } from 'lucide-react';
import { formatRupiah } from '../../../lib/format.js';
import { getKasirAction, getKasirTag, getPaymentLabel } from '../orderLabels.js';

const formatWait = (minutes) => (minutes < 1 ? 'baru saja' : `${minutes} menit lalu`);

export default function KasirOrderCard({ order, isNew, isBusy, waitMinutes, onAdvance }) {
  const action = getKasirAction(order);
  const items = Array.isArray(order.items) ? order.items : [];
  const paymentLabel = getPaymentLabel(order.midtrans_payment_type);

  return (
    <article
      data-new={isNew ? 'true' : undefined}
      data-order-code={order.order_code}
      className={`min-w-0 rounded-[var(--radius-card)] border bg-crema p-5 transition-colors ${
        isNew ? 'border-sand ring-2 ring-sand/45' : 'border-line'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <span className="inline-flex max-w-full break-words items-center rounded-xl bg-sand px-3.5 py-1.5 text-xl font-extrabold leading-tight text-roast [font-stretch:112%]">
            {getKasirTag(order)}
          </span>
          {isNew && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-facet/40 bg-facet/15 px-2.5 py-0.5 text-xs font-semibold text-facet">
              <span aria-hidden="true" className="h-1.5 w-1.5 rotate-45 bg-facet" />
              Baru
            </span>
          )}
        </div>
        <span className="shrink-0 pt-1 text-xs font-medium tabular-nums text-husk">
          {formatWait(waitMinutes)}
        </span>
      </div>

      <p className="mt-3.5 break-words text-lg font-semibold text-foam [font-stretch:106%]">
        {order.customer_name}
      </p>

      <ul className="mt-3 divide-y divide-line border-y border-line text-sm">
        {items.map((item, idx) => (
          <li key={`${order.id}-${idx}`} className="flex items-baseline gap-2 py-2.5 text-foam">
            <span className="shrink-0 font-bold tabular-nums text-sand">{item.quantity}×</span>
            <span className="min-w-0 break-words font-medium">
              {item.name}
              {item.variant ? <span className="text-husk"> ({item.variant})</span> : null}
            </span>
          </li>
        ))}
      </ul>

      {order.note && (
        <p className="mt-3 flex items-start gap-2.5 rounded-2xl border border-sand/35 bg-roast p-3.5 text-sm leading-6 text-sand">
          <StickyNote className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="min-w-0 break-words">{order.note}</span>
        </p>
      )}

      <div className="mt-3.5 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-xs">
        <span className="font-semibold tabular-nums text-foam">{formatRupiah(order.total)}</span>
        {paymentLabel && <span className="text-husk">{paymentLabel}</span>}
      </div>
      <p className="mt-1 break-all text-xs tabular-nums text-husk">{order.order_code}</p>

      {action && (
        <button
          type="button"
          disabled={isBusy}
          onClick={() => onAdvance(order, action.next)}
          className="btn-sand mt-4 min-h-12 w-full text-sm disabled:opacity-45"
        >
          {isBusy ? 'Menyimpan...' : action.label}
        </button>
      )}
    </article>
  );
}
