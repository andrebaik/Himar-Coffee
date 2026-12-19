import React from 'react';
import { MapPin, Phone, StickyNote, Trash2 } from 'lucide-react';
import Sheet from '../../../components/Sheet.jsx';
import { formatRupiah, formatTanggal } from '../../../lib/format.js';
import { getPaymentLabel, getTypeLabel } from '../orderLabels.js';
import {
  PAYMENT_STATUS_META,
  buildCustomerWaUrl,
  getAllowedFulfillmentOptions,
  getNextAction,
  isShippingType,
} from './orderHelpers.js';

function Field({ label, children }) {
  return (
    <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3 py-2 text-sm">
      <dt className="text-husk">{label}</dt>
      <dd className="min-w-0 break-words text-foam">{children}</dd>
    </div>
  );
}

// Panel detail satu pesanan (kanan di desktop, bawah di HP).
export default function OrderDetail({ order, open, onOpenChange, busy, onSetStatus, onCancel, onDelete }) {
  if (!order) return null;
  const items = Array.isArray(order.items) ? order.items : [];
  const isPaid = order.status === 'paid';
  const current = order.fulfillment_status || 'waiting';
  const action = getNextAction(order);
  const waUrl = buildCustomerWaUrl(order);
  const payMeta = PAYMENT_STATUS_META[order.status] || PAYMENT_STATUS_META.pending;
  const paymentLabel = getPaymentLabel(order.midtrans_payment_type);
  const selectId = `detail-progress-${order.id}`;

  const footer = (
    <div className="space-y-2 pb-1">
      {isPaid ? (
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[10rem] flex-1">
            <label htmlFor={selectId} className="adm-label mb-1.5">
              {current === 'completed' ? 'Progres (sudah selesai, ubah bila salah tandai)' : 'Progres'}
            </label>
            <select
              id={selectId}
              value={current}
              disabled={busy}
              onChange={(e) => onSetStatus(e.target.value)}
              className="adm-select"
            >
              {getAllowedFulfillmentOptions(order.fulfillment_type).map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          {action && current !== 'completed' && (
            <button type="button" disabled={busy} onClick={() => onSetStatus(action.next)} className="adm-btn-primary">
              {busy ? 'Menyimpan...' : action.label}
            </button>
          )}
        </div>
      ) : order.status === 'pending' ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-husk">Pembayaran belum masuk. Jangan siapkan dulu.</p>
          <button type="button" onClick={onCancel} className="adm-btn">
            Batalkan pesanan
          </button>
        </div>
      ) : (
        <p className="text-sm text-husk">Pesanan berakhir ({payMeta.label.toLowerCase()}). Tidak perlu tindakan.</p>
      )}
      {onDelete && (
        <button
          type="button"
          disabled={busy}
          onClick={onDelete}
          className="adm-btn-ghost -ml-2 text-husk hover:text-[var(--adm-danger,#b42318)]"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          Hapus pesanan
        </button>
      )}
    </div>
  );

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title={order.order_code}
      description={formatTanggal(order.created_at)}
      desktopWidth="32rem"
      tone="admin"
      footer={footer}
    >
      <div className="px-5 py-3">
        <dl className="divide-y divide-line">
          <Field label="Pemesan">
            <span className="font-semibold">{order.customer_name}</span>
            <span className="mt-0.5 flex flex-wrap items-center gap-x-3 text-husk">
              <span className="tabular-nums">{order.customer_phone || 'Tanpa nomor HP'}</span>
              {waUrl && (
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-facet underline-offset-4 hover:underline"
                >
                  <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                  Hubungi WA
                </a>
              )}
            </span>
          </Field>
          <Field label="Cara terima">{getTypeLabel(order)}</Field>
          <Field label="Pembayaran">
            {payMeta.label}
            {paymentLabel ? <span className="text-husk"> · {paymentLabel}</span> : null}
          </Field>
          {isShippingType(order.fulfillment_type) && (
            <Field label="Alamat">
              {order.delivery_address || 'Belum diisi'}
              {order.delivery_map_url && (
                <a
                  href={order.delivery_map_url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex min-h-11 w-fit items-center gap-1.5 font-semibold text-facet underline-offset-4 hover:underline"
                >
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  Buka di Google Maps
                </a>
              )}
            </Field>
          )}
        </dl>

        {order.note && (
          <p className="mt-3 flex items-start gap-2 rounded-md bg-bara/15 px-3 py-2 text-sm leading-snug text-foam">
            <StickyNote className="mt-0.5 h-4 w-4 shrink-0 text-bara" aria-hidden="true" />
            <span className="min-w-0 break-words">{order.note}</span>
          </p>
        )}

        <h3 className="mt-5 text-sm font-semibold text-foam">Pesanan</h3>
        <ul className="mt-1.5 divide-y divide-line border-y border-line text-sm">
          {items.map((item, idx) => (
            <li key={`${order.id}-${idx}`} className="flex items-baseline gap-2.5 py-2">
              <span className="w-7 shrink-0 text-right font-bold tabular-nums text-sand">{item.quantity}×</span>
              <span className="min-w-0 flex-1 break-words text-foam">
                {item.name}
                {item.variant ? <span className="text-husk"> · {item.variant}</span> : null}
                {item.is_signature ? <span className="text-facet"> · Signature</span> : null}
              </span>
              <span className="shrink-0 tabular-nums text-husk">{formatRupiah(item.unit_price * item.quantity)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-2 space-y-1 text-sm tabular-nums">
          <div className="flex justify-between text-husk">
            <dt>Subtotal</dt>
            <dd>{formatRupiah(order.subtotal)}</dd>
          </div>
          {order.delivery_fee > 0 && (
            <div className="flex justify-between text-husk">
              <dt>Ongkir</dt>
              <dd>{formatRupiah(order.delivery_fee)}</dd>
            </div>
          )}
          <div className="flex justify-between pt-1 text-base font-semibold text-foam">
            <dt>Total</dt>
            <dd>{formatRupiah(order.total)}</dd>
          </div>
        </dl>
      </div>
    </Sheet>
  );
}
