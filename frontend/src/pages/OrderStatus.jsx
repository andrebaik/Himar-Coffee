import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Check, Copy, MapPin, RefreshCw } from 'lucide-react';
import { getOrderStatus } from '../api/orders.js';
import { formatRupiah } from '../lib/format.js';
import toast from 'react-hot-toast';
import { STORE } from '../lib/store.js';

const POLL_INTERVAL_MS = 3000;
const FULFILLMENT_POLL_MS = 15000;
const RETRY_DELAYS_MS = [5000, 10000, 20000, 30000];

const getFulfillmentSteps = (fulfillmentType, tableNumber) =>
  fulfillmentType === 'dine_in'
    ? [
        { key: 'waiting', label: 'Antrean dapur', desc: 'Pesanan masuk ke barista' },
        { key: 'preparing', label: 'Disiapkan', desc: 'Minuman & menu sedang diracik' },
        { key: 'ready', label: 'Diantar ke meja', desc: `Barista mengantar ke Meja ${tableNumber}` },
        { key: 'completed', label: 'Selesai', desc: 'Pesanan telah diterima' },
      ]
    : fulfillmentType === 'out_of_town'
    ? [
        { key: 'waiting', label: 'Antrean dapur', desc: 'Pesanan masuk ke barista' },
        { key: 'preparing', label: 'Disiapkan', desc: 'Signature Coffee sedang dikemas' },
        { key: 'delivering', label: 'Dikirim (Luar Kota)', desc: 'Paket menuju kota tujuan' },
        { key: 'completed', label: 'Selesai', desc: 'Pesanan telah diterima' },
      ]
    : fulfillmentType === 'delivery'
      ? [
          { key: 'waiting', label: 'Antrean dapur', desc: 'Pesanan masuk ke barista' },
          { key: 'preparing', label: 'Disiapkan', desc: 'Minuman & menu sedang diracik' },
          { key: 'delivering', label: 'Diantar', desc: 'Kurir menuju titik lokasimu' },
          { key: 'completed', label: 'Selesai', desc: 'Pesanan telah tiba' },
        ]
      : [
          { key: 'waiting', label: 'Antrean dapur', desc: 'Pesanan masuk ke barista' },
          { key: 'preparing', label: 'Disiapkan', desc: 'Minuman & menu sedang diracik' },
          { key: 'ready', label: 'Siap diambil', desc: 'Ambil pesanan di meja bar' },
          { key: 'completed', label: 'Selesai', desc: 'Pesanan telah diterima' },
        ];

const FULFILLMENT_HEADLINES = {
  waiting: 'Pesananmu sudah masuk antrean barista.',
  preparing: 'Barista sedang menyiapkan pesananmu.',
  ready: 'Pesananmu siap. Ambil di meja bar, sebutkan namamu.',
  delivering: 'Pesananmu sedang dalam perjalanan.',
  completed: 'Pesanan selesai. Selamat menikmati.',
};

const STATUS_META = {
  pending: {
    label: 'Menunggu pembayaran',
    description: 'Selesaikan pembayaran di jendela Midtrans. Halaman ini berubah otomatis begitu pembayaran masuk.',
  },
  paid: {
    label: 'Pembayaran diterima',
    description: 'Terima kasih. Kami hubungi nomor WhatsApp-mu kalau ada kendala.',
  },
  failed: {
    label: 'Pembayaran gagal',
    description: 'Pembayaran tidak berhasil. Pesan ulang dari halaman menu.',
  },
  expired: {
    label: 'Waktu bayar habis',
    description: 'Pesanan tidak dibayar tepat waktu. Pesan ulang dari halaman menu.',
  },
  cancelled: {
    label: 'Pesanan dibatalkan',
    description: 'Pesanan ini dibatalkan. Pesan ulang dari halaman menu.',
  },
};

export default function OrderStatus() {
  const { code } = useParams();
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [offline, setOffline] = useState(false);
  const pollRef = useRef(null);

  useEffect(() => {
    document.title = 'Status pesanan | Himar Coffee Garut';
  }, []);

  useEffect(() => {
    let active = true;
    let failures = 0;
    let finished = false;
    let fetching = false;

    const isVisible = () => document.visibilityState !== 'hidden';

    const schedule = (delay) => {
      clearTimeout(pollRef.current);
      if (!active || finished || delay == null) return;
      pollRef.current = setTimeout(fetchStatus, delay);
    };

    const nextDelay = (data) => {
      if (data.status === 'pending') return POLL_INTERVAL_MS;
      if (data.status === 'paid' && (data.fulfillment_status || 'waiting') !== 'completed') return FULFILLMENT_POLL_MS;
      return null;
    };

    async function fetchStatus() {
      clearTimeout(pollRef.current);
      if (!active || finished || fetching) return;
      if (!isVisible()) return; // dilanjutkan oleh visibilitychange
      fetching = true;
      try {
        const data = await getOrderStatus(code);
        if (!active) return;
        failures = 0;
        setOrder(data);
        setOffline(false);
        setNotFound(false);
        setIsLoading(false);
        const delay = nextDelay(data);
        if (delay == null) finished = true;
        schedule(delay);
      } catch (err) {
        if (!active) return;
        const httpStatus = err?.response?.status;
        if (httpStatus === 404 || httpStatus === 400) {
          finished = true;
          setNotFound(true);
          setOffline(false);
          setIsLoading(false);
        } else {
          const delay = RETRY_DELAYS_MS[Math.min(failures, RETRY_DELAYS_MS.length - 1)];
          failures += 1;
          setOffline(true);
          schedule(delay);
        }
      } finally {
        fetching = false;
      }
    }

    const onVisibility = () => {
      if (isVisible()) fetchStatus();
      else clearTimeout(pollRef.current);
    };
    document.addEventListener('visibilitychange', onVisibility);

    fetchStatus();

    return () => {
      active = false;
      clearTimeout(pollRef.current);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [code]);

  if (isLoading && !notFound) {
    return (
      <div className="wrap max-w-3xl py-16" aria-busy="true">
        <div className="skeleton-night h-12 w-2/3 rounded-full" />
        <div className="skeleton-night mt-4 h-5 w-1/2 rounded-full" />
        <div className="skeleton-night mt-10 h-64 rounded-[var(--radius-sheet)]" />
      </div>
    );
  }

  if (notFound || !order) {
    return (
      <div className="wrap max-w-xl py-24 text-center">
        <h1 className="headline text-4xl">Pesanan tidak ditemukan</h1>
        <p className="mt-4 text-husk">Periksa lagi tautan atau kode pesananmu. Kalau masih bermasalah, hubungi barista lewat WhatsApp.</p>
        <button type="button" onClick={() => navigate('/menu')} className="btn-sand mt-8">
          Kembali ke menu
        </button>
      </div>
    );
  }

  const meta = STATUS_META[order.status] || STATUS_META.pending;
  const isPaid = order.status === 'paid';
  const isPending = order.status === 'pending';
  const isFailed = !isPaid && !isPending;
  const fulfillmentStatus = order.fulfillment_status || 'waiting';
  const steps = getFulfillmentSteps(order.fulfillment_type, order.table_number);
  const activeStepIdx = Math.max(0, steps.findIndex((st) => st.key === fulfillmentStatus));
  const isDineIn = order.fulfillment_type === 'dine_in';
  const headlines = isDineIn
    ? { ...FULFILLMENT_HEADLINES, ready: `Pesananmu sedang diantar ke Meja ${order.table_number}.` }
    : FULFILLMENT_HEADLINES;
  const statusHeadline = isPaid ? headlines[fulfillmentStatus] || meta.description : meta.description;
  const isShipping = order.fulfillment_type === 'delivery' || order.fulfillment_type === 'out_of_town';

  const copyCode = () => {
    navigator.clipboard?.writeText(order.order_code);
    toast.success(`Kode ${order.order_code} disalin`);
  };

  return (
    <div className="wrap max-w-4xl pb-[var(--section-space)] pt-8 md:pt-14">
      <div role="status" aria-live="polite">
        <button
          type="button"
          onClick={copyCode}
          className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line-strong px-4 text-sm tabular-nums text-husk hover:text-sand"
          aria-label={`Salin kode pesanan ${order.order_code}`}
        >
          {order.order_code}
          <Copy className="h-4 w-4" aria-hidden="true" />
        </button>
        <h1 className={`display mt-5 text-[clamp(2.4rem,6.5vw,4.5rem)] ${isFailed ? 'text-husk' : ''}`}>{meta.label}</h1>
        <p className="prose-night mt-4 text-lg">{statusHeadline}</p>
        {offline && (
          <p className="mt-4 inline-flex items-center gap-2 text-sm text-husk">
            <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />
            Koneksi terputus. Mencoba lagi otomatis.
          </p>
        )}
        {isPending && (
          <p className="mt-4 inline-flex items-center gap-2 text-sm text-husk">
            <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />
            Mengecek pembayaran otomatis
          </p>
        )}
      </div>

      {isPaid && (
        <section aria-labelledby="progress-title" className="mt-10 rounded-[var(--radius-sheet)] bg-crema p-5 md:p-8">
          <div className="flex items-center justify-between gap-3">
            <h2 id="progress-title" className="headline text-xl">Progres pesanan</h2>
            {fulfillmentStatus !== 'completed' && (
              <span className="inline-flex items-center gap-1.5 text-sm text-husk">
                <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                Diperbarui otomatis
              </span>
            )}
          </div>

          {/* Urutan nyata, jadi garis waktu bernomor memang tepat di sini */}
          <ol className="mt-6 grid gap-0 sm:grid-cols-4 sm:gap-4">
            {steps.map((step, idx) => {
              const done = idx < activeStepIdx || fulfillmentStatus === 'completed';
              const current = idx === activeStepIdx && fulfillmentStatus !== 'completed';
              return (
                <li key={step.key} className="relative flex gap-4 pb-6 last:pb-0 sm:flex-col sm:gap-3 sm:pb-0">
                  {idx < steps.length - 1 && (
                    <span
                      aria-hidden="true"
                      className={`absolute left-[0.9375rem] top-9 h-[calc(100%-2.25rem)] w-px sm:left-9 sm:top-[0.9375rem] sm:h-px sm:w-[calc(100%-1.25rem)] ${done ? 'bg-facet/60' : 'bg-line-strong'}`}
                    />
                  )}
                  <span
                    className={`relative flex h-[1.875rem] w-[1.875rem] shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
                      done ? 'bg-facet text-roast' : current ? 'bg-sand text-roast ring-4 ring-sand/20' : 'border border-line-strong text-husk'
                    }`}
                    aria-hidden="true"
                  >
                    {done ? <Check className="h-4 w-4" /> : idx + 1}
                  </span>
                  <div>
                    <p className={`font-semibold ${current || done ? 'text-foam' : 'text-husk'}`}>
                      {step.label}
                      {current && <span className="sr-only"> (sekarang)</span>}
                    </p>
                    <p className="mt-0.5 text-sm leading-6 text-husk">{step.desc}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      <section aria-labelledby="detail-title" className="mt-8 rounded-[var(--radius-sheet)] border border-line p-5 md:p-8">
        <h2 id="detail-title" className="headline text-xl">Detail pesanan</h2>
        <ul className="mt-4 divide-y divide-line">
          {order.items.map((item, idx) => (
            <li key={idx} className="flex items-start justify-between gap-4 py-3">
              <div className="min-w-0">
                <p className="font-medium text-foam">
                  {item.name}
                  {item.variant ? `, ${item.variant}` : ''}
                </p>
                <p className="text-sm tabular-nums text-husk">
                  {formatRupiah(item.unit_price)} × {item.quantity}
                </p>
              </div>
              <p className="tabular-nums text-sand">{formatRupiah(item.unit_price * item.quantity)}</p>
            </li>
          ))}
        </ul>

        <dl className="mt-3 grid gap-2 border-t border-line pt-4">
          <div className="flex justify-between">
            <dt className="text-husk">Subtotal</dt>
            <dd className="tabular-nums">{formatRupiah(order.subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-husk">Ongkir</dt>
            <dd className="tabular-nums">{order.delivery_fee > 0 ? formatRupiah(order.delivery_fee) : 'Gratis'}</dd>
          </div>
          <div className="mt-1 flex items-baseline justify-between border-t border-line pt-3">
            <dt className="font-semibold">Total</dt>
            <dd className="headline text-2xl tabular-nums">{formatRupiah(order.total)}</dd>
          </div>
        </dl>

        <dl className="mt-6 grid gap-4 border-t border-line pt-5 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-husk">Cara terima</dt>
            <dd className="mt-1 text-foam">
              {isDineIn
                ? `Makan di tempat, Meja ${order.table_number}`
                : order.fulfillment_type === 'out_of_town'
                ? 'Order luar kota'
                : order.fulfillment_type === 'delivery'
                  ? 'Himar Delivery'
                  : `Ambil di kedai, ${STORE.street}`}
            </dd>
          </div>
          {isShipping && order.delivery_address && (
            <div>
              <dt className="text-husk">Alamat</dt>
              <dd className="mt-1 text-foam">{order.delivery_address}</dd>
              {order.delivery_map_url && (
                <a href={order.delivery_map_url} target="_blank" rel="noreferrer" className="link-night text-sm">
                  <MapPin className="mr-1 h-4 w-4" aria-hidden="true" />
                  Buka di Google Maps
                </a>
              )}
            </div>
          )}
          {order.midtrans_payment_type && (
            <div>
              <dt className="text-husk">Metode bayar</dt>
              <dd className="mt-1 text-foam">{order.midtrans_payment_type}</dd>
            </div>
          )}
          {order.note && (
            <div className="sm:col-span-2">
              <dt className="text-husk">Catatan</dt>
              <dd className="mt-1 text-foam">{order.note}</dd>
            </div>
          )}
        </dl>
      </section>

      <div className="mt-8 flex flex-wrap gap-3">
        <button type="button" onClick={() => navigate('/menu')} className="btn-sand">
          Pesan lagi
        </button>
        <button type="button" onClick={copyCode} className="btn-ghost">
          Salin kode pesanan
        </button>
      </div>
    </div>
  );
}
