import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CheckCircle2, XCircle, Clock, MapPin, Store, RefreshCw, ReceiptText, Coffee, Truck, PackageCheck, Globe } from 'lucide-react';
import { getOrderStatus } from '../api/orders.js';
import { formatRupiah } from '../lib/format.js';
import { Reveal } from '../components/Motion.jsx';
import toast from 'react-hot-toast';

const POLL_INTERVAL_MS = 3000;
const FULFILLMENT_POLL_MS = 6000;

const getFulfillmentSteps = (fulfillmentType) =>
  fulfillmentType === 'out_of_town'
    ? [
        { key: 'waiting', label: 'Antrean dapur', desc: 'Pesanan masuk ke barista', icon: ReceiptText },
        { key: 'preparing', label: 'Disiapkan', desc: 'Signature Coffee sedang dikemas', icon: Coffee },
        { key: 'delivering', label: 'Dikirim (Luar Kota)', desc: 'Paket menuju kota tujuan', icon: Globe },
        { key: 'completed', label: 'Selesai', desc: 'Pesanan telah diterima', icon: PackageCheck },
      ]
    : fulfillmentType === 'delivery'
      ? [
          { key: 'waiting', label: 'Antrean dapur', desc: 'Pesanan masuk ke barista', icon: ReceiptText },
          { key: 'preparing', label: 'Disiapkan', desc: 'Minuman & menu sedang diracik', icon: Coffee },
          { key: 'delivering', label: 'Diantar', desc: 'Kurir menuju titik lokasimu', icon: Truck },
          { key: 'completed', label: 'Selesai', desc: 'Pesanan telah tiba', icon: PackageCheck },
        ]
      : [
          { key: 'waiting', label: 'Antrean dapur', desc: 'Pesanan masuk ke barista', icon: ReceiptText },
          { key: 'preparing', label: 'Disiapkan', desc: 'Minuman & menu sedang diracik', icon: Coffee },
          { key: 'ready', label: 'Siap diambil', desc: 'Ambil pesanan di meja bar', icon: Store },
          { key: 'completed', label: 'Selesai', desc: 'Pesanan telah diterima', icon: PackageCheck },
        ];

const FULFILLMENT_HEADLINES = {
  waiting: 'Pesananmu sudah masuk antrean dan segera disiapkan barista.',
  preparing: 'Barista sedang meracik pesananmu dengan hangat!',
  ready: 'Pesananmu sudah siap diambil di meja bar Himar Coffee!',
  delivering: 'Pesananmu sedang dalam perjalanan lewat Himar Delivery!',
  completed: 'Pesanan selesai. Selamat menikmati sajian Himar Coffee!',
};

const STATUS_META = {
  pending: {
    label: 'Menunggu Pembayaran',
    tone: 'border-black bg-[#f3ecde] text-black',
    icon: Clock,
    description: 'Selesaikan pembayaran lewat popup Midtrans. Halaman ini diperbarui otomatis setelah pembayaran diterima.',
  },
  paid: {
    label: 'Pembayaran Diterima',
    tone: 'border-black bg-black text-white',
    icon: CheckCircle2,
    description: 'Terima kasih! Pesananmu sedang disiapkan barista. Kami akan menghubungi nomor HP-mu bila ada kendala.',
  },
  failed: {
    label: 'Pembayaran Gagal',
    tone: 'border-[#d22226] bg-[#fff5f5] text-[#d22226]',
    icon: XCircle,
    description: 'Pembayaran tidak berhasil atau dibatalkan. Silakan pesan ulang dari halaman menu.',
  },
  expired: {
    label: 'Pesanan Kedaluwarsa',
    tone: 'border-[#d22226] bg-[#fff5f5] text-[#d22226]',
    icon: XCircle,
    description: 'Waktu pembayaran habis. Silakan pesan ulang dari halaman menu.',
  },
  cancelled: {
    label: 'Pesanan Dibatalkan',
    tone: 'border-[#d22226] bg-[#fff5f5] text-[#d22226]',
    icon: XCircle,
    description: 'Pesanan dibatalkan. Silakan pesan ulang dari halaman menu.',
  },
};

export default function OrderStatus() {
  const { code } = useParams();
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const pollRef = useRef(null);

  useEffect(() => {
    document.title = 'Status Pesanan — Himar Coffee Garut';
  }, []);

  useEffect(() => {
    let active = true;

    const scheduleNext = (data) => {
      clearTimeout(pollRef.current);
      if (!active || !data) return;

      if (data.status === 'pending') {
        pollRef.current = setTimeout(fetchStatus, POLL_INTERVAL_MS);
      } else if (data.status === 'paid' && (data.fulfillment_status || 'waiting') !== 'completed') {
        pollRef.current = setTimeout(fetchStatus, FULFILLMENT_POLL_MS);
      }
    };

    const fetchStatus = async () => {
      try {
        const data = await getOrderStatus(code);
        if (!active) return;
        setOrder(data);
        setError(null);
        scheduleNext(data);
      } catch (err) {
        if (!active) return;
        setError(err?.response?.data?.error?.message || 'Pesanan tidak ditemukan');
        clearTimeout(pollRef.current);
      } finally {
        if (active) setIsLoading(false);
      }
    };

    fetchStatus();

    return () => {
      active = false;
      clearTimeout(pollRef.current);
    };
  }, [code]);

  if (isLoading) {
    return (
      <div className="craft-ui-layer mx-auto max-w-3xl px-5 py-20" aria-busy="true">
        <div className="mx-auto h-40 max-w-md animate-pulse bg-[#f3ecde]" />
        <div className="mx-auto mt-6 h-6 w-56 animate-pulse bg-[#f3ecde]" />
        <div className="mx-auto mt-3 h-4 w-72 animate-pulse bg-[#f3ecde]" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="craft-ui-layer mx-auto max-w-3xl px-5 py-20 text-center text-black">
        <XCircle className="mx-auto mb-4 h-10 w-10 text-[#d22226]" aria-hidden="true" />
        <h1
          className="text-3xl uppercase tracking-[0.03em] text-black md:text-4xl"
          style={{ fontFamily: 'var(--craft-font-display)' }}
        >
          Pesanan tidak ditemukan
        </h1>
        <p className="mx-auto mt-4 max-w-md text-sm leading-7 text-[#444444]">
          {error || 'Kode pesanan tidak dikenali. Periksa kembali tautanmu.'}
        </p>
        <button
          type="button"
          onClick={() => navigate('/menu')}
          className="mt-8 inline-flex min-h-12 items-center justify-center border border-black !bg-black px-6 text-xs font-bold uppercase tracking-[0.14em] !text-white transition hover:!bg-[#1e1d19]"
        >
          Kembali ke Menu
        </button>
      </div>
    );
  }

  const meta = STATUS_META[order.status] || STATUS_META.pending;
  const StatusIcon = meta.icon;
  const isPaid = order.status === 'paid';
  const fulfillmentStatus = order.fulfillment_status || 'waiting';
  const steps = getFulfillmentSteps(order.fulfillment_type);
  const activeStepIdx = Math.max(
    0,
    steps.findIndex((s) => s.key === fulfillmentStatus)
  );
  const statusHeadline = isPaid
    ? FULFILLMENT_HEADLINES[fulfillmentStatus] || meta.description
    : meta.description;

  return (
    <div className="craft-ui-layer bg-[#fffbf2] text-black">
      <section className="border-b border-black bg-[#1e1d19] text-white">
        <div className="mx-auto max-w-4xl px-4 py-8 md:px-5 md:py-14">
          <p
            className="text-2xl md:text-3xl text-[#c7a17a]"
            style={{ fontFamily: 'var(--craft-font-script)' }}
          >
            Pelacakan Pesanan · {order.order_code}
          </p>
          <h1
            className="mt-2 text-3xl uppercase leading-[0.96] tracking-[0.02em] text-white md:text-6xl"
            style={{ fontFamily: 'var(--craft-font-display)' }}
          >
            {meta.label}
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-white/80">{statusHeadline}</p>
          {order.status === 'pending' && (
            <p className="mt-3 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#c7a17a]">
              <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              Memeriksa status pembayaran otomatis…
            </p>
          )}
        </div>
      </section>

      <div className="mx-auto max-w-4xl px-4 py-8 md:px-5 md:py-14">
        <Reveal variant="up">
          <div className={`border p-5 md:p-6 ${meta.tone}`} role="status" aria-live="polite">
            <div className="flex items-center gap-3.5">
              <StatusIcon className="h-6 w-6 shrink-0" aria-hidden="true" />
              <p className="text-xs font-bold uppercase tracking-[0.14em]">
                Kode Pesanan: {order.order_code} · Status: {meta.label}
              </p>
            </div>
          </div>
        </Reveal>

        {isPaid && (
          <Reveal variant="up" delay={90}>
            <section
              aria-label="Progres pemenuhan pesanan"
              className="mt-6 border border-black bg-white p-6 md:p-8"
            >
              <div className="flex items-center justify-between gap-3">
                <p className="text-[0.7rem] font-bold uppercase tracking-[0.14em] text-[#6f4e2a]">
                  Progres Pesanan
                </p>
                {fulfillmentStatus !== 'completed' && (
                  <span className="inline-flex items-center gap-1.5 text-xs text-[#444444]">
                    <RefreshCw className="h-3 w-3 animate-spin text-black" aria-hidden="true" />
                    Diperbarui otomatis
                  </span>
                )}
              </div>

              <ol className="mt-5 grid gap-3 sm:grid-cols-4">
                {steps.map((step, idx) => {
                  const StepIcon = step.icon;
                  const isDone = idx < activeStepIdx || fulfillmentStatus === 'completed';
                  const isCurrent = idx === activeStepIdx && fulfillmentStatus !== 'completed';
                  return (
                    <li
                      key={step.key}
                      className={`border p-4 transition-all duration-500 ease-[var(--ease-out-expo)] ${
                        isCurrent
                          ? 'border-black bg-black text-white'
                          : isDone
                            ? 'border-black bg-[#f3ecde] text-black'
                            : 'border-black/20 bg-transparent text-black opacity-60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <StepIcon
                          className={`h-4 w-4 ${
                            isCurrent
                              ? 'text-[#c7a17a]'
                              : isDone
                                ? 'text-black'
                                : 'text-[#54595f]'
                          }`}
                          aria-hidden="true"
                        />
                        <span
                          className={`text-[0.62rem] font-bold uppercase tracking-[0.12em] ${
                            isCurrent ? 'text-[#c7a17a]' : 'text-[#54595f]'
                          }`}
                        >
                          0{idx + 1}
                        </span>
                      </div>
                      <p className="mt-3 text-xs font-bold uppercase tracking-[0.08em]">
                        {step.label}
                      </p>
                      <p className={`mt-1 text-xs leading-5 ${isCurrent ? 'text-white/80' : 'text-[#444444]'}`}>
                        {step.desc}
                      </p>
                    </li>
                  );
                })}
              </ol>
            </section>
          </Reveal>
        )}

        <Reveal variant="up" delay={160}>
          <section aria-label="Detail pesanan" className="mt-8 border border-black bg-white p-6 md:p-8">
            <h2
              className="flex items-center gap-2 text-2xl md:text-3xl uppercase tracking-[0.03em] text-black"
              style={{ fontFamily: 'var(--craft-font-display)' }}
            >
              <ReceiptText className="h-5 w-5 text-[#6f4e2a]" aria-hidden="true" />
              Detail Pesanan
            </h2>

            <div className="mt-5 divide-y divide-black/15 border-y border-black">
              {order.items.map((item, idx) => (
                <div key={idx} className="flex items-start justify-between gap-4 py-3.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-black">
                      {item.name}
                      {item.variant ? ` (${item.variant})` : ''}
                    </p>
                    <p className="mt-0.5 text-xs text-[#54595f]">
                      {formatRupiah(item.unit_price)} × {item.quantity}
                    </p>
                  </div>
                  <p className="text-sm font-bold text-black">
                    {formatRupiah(item.unit_price * item.quantity)}
                  </p>
                </div>
              ))}
            </div>

            <dl className="mt-5 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-[#444444]">Subtotal</dt>
                <dd className="font-semibold text-black">{formatRupiah(order.subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#444444]">Ongkir</dt>
                <dd className="font-semibold text-black">
                  {order.delivery_fee > 0 ? formatRupiah(order.delivery_fee) : 'Gratis'}
                </dd>
              </div>
              <div className="flex justify-between border-t border-black pt-3">
                <dt className="font-bold uppercase tracking-[0.06em] text-black">Total</dt>
                <dd
                  className="text-2xl md:text-3xl leading-none text-black"
                  style={{ fontFamily: 'var(--craft-font-display)' }}
                >
                  {formatRupiah(order.total)}
                </dd>
              </div>
            </dl>

            <div className="mt-6 grid gap-3 border-t border-black/20 pt-5 text-sm text-[#444444] sm:grid-cols-2">
              <p className="flex items-center gap-2">
                {order.fulfillment_type === 'out_of_town' ? (
                  <>
                    <Globe className="h-4 w-4 shrink-0 text-[#6f4e2a]" aria-hidden="true" />
                    <span>Order Luar Kota — {order.delivery_address}</span>
                  </>
                ) : order.fulfillment_type === 'delivery' ? (
                  <>
                    <MapPin className="h-4 w-4 shrink-0 text-[#6f4e2a]" aria-hidden="true" />
                    <span>Himar Delivery — {order.delivery_address}</span>
                  </>
                ) : (
                  <>
                    <Store className="h-4 w-4 shrink-0 text-[#6f4e2a]" aria-hidden="true" />
                    <span>Ambil di kedai (Jl. Ahmad Yani No. 202, Garut Kota)</span>
                  </>
                )}
              </p>
              {(order.fulfillment_type === 'delivery' || order.fulfillment_type === 'out_of_town') &&
                order.delivery_map_url && (
                  <p className="sm:col-span-2">
                    Titik lokasi:{' '}
                    <a
                      href={order.delivery_map_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-bold text-black underline"
                    >
                      <MapPin className="h-4 w-4" aria-hidden="true" />
                      Buka di Google Maps
                    </a>
                  </p>
                )}
              {order.midtrans_payment_type && (
                <p>
                  Metode bayar: <strong className="text-black">{order.midtrans_payment_type}</strong>
                </p>
              )}
              {order.note && <p className="sm:col-span-2">Catatan: {order.note}</p>}
            </div>
          </section>
        </Reveal>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(order.order_code);
              toast.success(`Kode ${order.order_code} disalin`);
            }}
            className="inline-flex min-h-12 items-center justify-center border border-black !bg-black px-6 text-xs font-bold uppercase tracking-[0.14em] !text-white transition hover:!bg-[#1e1d19]"
          >
            Salin Kode Pesanan
          </button>
          <button
            type="button"
            onClick={() => navigate('/menu')}
            className="inline-flex min-h-12 items-center justify-center border border-black !bg-white px-6 text-xs font-bold uppercase tracking-[0.14em] !text-black transition hover:!bg-black hover:!text-white"
          >
            Pesan Lagi
          </button>
        </div>
      </div>
    </div>
  );
}
