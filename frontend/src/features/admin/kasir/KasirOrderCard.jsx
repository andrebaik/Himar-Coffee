import React from 'react';
import { StickyNote } from 'lucide-react';
import { formatRupiah } from '../../../lib/format.js';
import { getKasirAction, getKasirTag, getPaymentLabel } from '../orderLabels.js';

const formatWait = (minutes) => (minutes < 1 ? 'baru saja' : `${minutes} menit lalu`);

export default function KasirOrderCard({ order, isNew, isBusy, waitMinutes, onAdvance }) {
  const action = getKasirAction(order);
  const items = Array.isArray(order.items) ? order.items : [];

  return (
    <article
      data-new={isNew ? 'true' : undefined}
      data-order-code={order.order_code}
      className={`min-w-0 border bg-crema p-4 transition ${isNew ? 'border-sand ring-2 ring-sand/70' : 'border-line-strong'}`}
    >
      <div className="flex items-start justify-between gap-3">
        <span className="inline-block max-w-full break-words bg-sand px-3 py-1 text-2xl font-bold leading-tight text-roast [font-stretch:110%]">
          {getKasirTag(order)}
        </span>
        <span className="shrink-0 pt-1 text-xs font-bold text-husk">{formatWait(waitMinutes)}</span>
      </div>

      <p className="mt-3 break-words text-lg font-semibold text-foam [font-stretch:110%]">{order.customer_name}</p>

      <ul className="mt-3 divide-y divide-line-strong border-y border-line-strong text-sm">
        {items.map((item, idx) => (
          <li key={`${order.id}-${idx}`} className="py-2 font-semibold text-foam">
            <span className="break-words">
              {item.quantity}× {item.name}
              {item.variant ? ` (${item.variant})` : ''}
            </span>
          </li>
        ))}
      </ul>

      {order.note && (
        <p className="mt-3 flex items-start gap-2 border border-sand/60 bg-crema-high p-3 text-sm leading-6 text-sand">
          <StickyNote className="mt-1 h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="min-w-0 break-words">{order.note}</span>
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-xs text-husk">
        <span className="font-bold text-foam">{formatRupiah(order.total)}</span>
        {getPaymentLabel(order.midtrans_payment_type) && <span>{getPaymentLabel(order.midtrans_payment_type)}</span>}
      </div>
      <p className="mt-1 break-all font-mono text-[0.65rem] text-husk">{order.order_code}</p>

      {action && (
        <button
          type="button"
          disabled={isBusy}
          onClick={() => onAdvance(order, action.next)}
          className="mt-4 inline-flex min-h-12 w-full items-center justify-center bg-sand px-4 text-sm font-bold text-roast transition hover:bg-foam disabled:opacity-50"
        >
          {isBusy ? 'Menyimpan…' : action.label}
        </button>
      )}
    </article>
  );
}
