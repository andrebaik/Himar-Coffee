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
    tone: 'border-[#d9a441]/50 bg-[#fdf6e7] text-[#8a6414]',
    icon: Clock,
    description: 'Selesaikan pembayaran lewat popup Midtrans. Halaman ini diperbarui otomatis setelah pembayaran diterima.',
  },
  paid: {
    label: 'Pembayaran Diterima',
    tone: 'border-[#6f8f72]/50 bg-[#f2f6f2] text-[#3f5c42]',
    icon: CheckCircle2,
    description: 'Terima kasih! Pesananmu sedang disiapkan barista. Kami akan menghubungi nomor HP-mu bila ada kendala.',
  },
  failed: {
    label: 'Pembayaran Gagal',
    tone: 'border-[#b5532c]/50 bg-[#fff8f3] text-[#8c3f25]',
    icon: XCircle,
    description: 'Pembayaran tidak berhasil atau dibatalkan. Silakan pesan ulang dari halaman menu.',
  },
  expired: {
    label: 'Pesanan Kedaluwarsa',
    tone: 'border-[#b5532c]/50 bg-[#fff8f3] text-[#8c3f25]',
    icon: XCircle,
    description: 'Waktu pembayaran habis. Silakan pesan ulang dari halaman menu.',
  },
  cancelled: {
    label: 'Pesanan Dibatalkan',
    tone: 'border-[#b5532c]/50 bg-[#fff8f3] text-[#8c3f25]',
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
      <div className="mx-auto max-w-3xl px-5 py-20" aria-busy="true">
        <div className="mx-auto h-40 max-w-md animate-pulse bg-[#eee5d8]" />
        <div className="mx-auto mt-6 h-6 w-56 animate-pulse bg-[#eee5d8]" />
        <div className="mx-auto mt-3 h-4 w-72 animate-pulse bg-[#eee5d8]" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-20 text-center">
        <XCircle className="mx-auto mb-4 h-10 w-10 text-[#b5532c]" aria-hidden="true" />
        <h1 className="font-serif text-4xl text-[#281a13]">Pesanan tidak ditemukan</h1>
        <p className="mx-auto mt-4 max-w-md text-sm leading-7 text-[#6b625b]">
          {error || 'Kode pesanan tidak dikenali. Periksa kembali tautanmu.'}
        </p>
        <button
          type="button"
          onClick={() => navigate('/menu')}
          className="mt-8 inline-flex min-h-12 items-center justify-center bg-[#b5532c] px-6 text-xs font-bold uppercase tracking-[0.1em] text-white transition hover:bg-[#8c3f25]"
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
    <div className="bg-[#f3ece0]">
      <section className="bg-[#1a110c] text-[#fbf7f0]">
        <div className="editorial-container max-w-4xl py-10 md:py-14">
          <p className="editorial-kicker text-[#e08b65]">
            <span className="h-px w-7 bg-[#e08b65]" aria-hidden="true" />
            Pelacakan Pesanan · {order.order_code}
          </p>
          <h1 className="mt-4 font-serif text-4xl font-medium leading-[0.96] tracking-[-0.04em] text-[#fbf7f0] md:text-5xl">
            {meta.label}
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-[#f3ece0]/74">{statusHeadline}</p>
          {order.status === 'pending' && (
            <p className="mt-3 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#e08b65]">
              <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              Memeriksa status pembayaran otomatis…
            </p>
          )}
        </div>
      </section>

      <div className="mx-auto max-w-4xl px-5 py-10 md:py-14">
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
          className="mt-6 border border-[#ded2c1] bg-[#fffdf8] p-6 md:p-8"
        >
          <div className="flex items-center justify-between gap-3">
            <p className="text-[0.68rem] font-bold uppercase tracking-[0.14em] text-[#4f6d52]">
              Progres Pesanan
            </p>
            {fulfillmentStatus !== 'completed' && (
              <span className="inline-flex items-center gap-1.5 text-xs text-[#6b625b]">
                <RefreshCw className="h-3 w-3 animate-spin text-[#b5532c]" aria-hidden="true" />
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
                      ? 'border-[#b5532c] bg-[#fff8f3] shadow-xs'
                      : isDone
                        ? 'border-[#6f8f72]/60 bg-[#f2f6f2]'
                        : 'border-[#ded2c1] bg-transparent opacity-60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <StepIcon
                      className={`h-4 w-4 ${
                        isCurrent
                          ? 'text-[#b5532c]'
                          : isDone
                            ? 'text-[#4f6d52]'
                            : 'text-[#6b625b]'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="text-[0.62rem] font-bold uppercase tracking-[0.12em] text-[#6b625b]">
                      0{idx + 1}
                    </span>
                  </div>
                  <p className="mt-3 text-xs font-bold uppercase tracking-[0.08em] text-[#281a13]">
                    {step.label}
                  </p>
                  <p className="mt-1 text-xs leading-5 text-[#6b625b]">{step.desc}</p>
                </li>
              );
            })}
          </ol>
        </section>
        </Reveal>
      )}

      <Reveal variant="up" delay={160}>
      <section aria-label="Detail pesanan" className="mt-8 border border-[#ded2c1] bg-[#fffdf8] p-6 md:p-8">
        <h2 className="flex items-center gap-2 font-serif text-2xl text-[#281a13]">
          <ReceiptText className="h-5 w-5 text-[#b5532c]" aria-hidden="true" />
          Detail Pesanan
        </h2>

        <div className="mt-5 divide-y divide-[#ded2c1] border-y border-[#ded2c1]">
          {order.items.map((item, idx) => (
            <div key={idx} className="flex items-start justify-between gap-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[#281a13]">
                  {item.name}
                  {item.variant ? ` (${item.variant})` : ''}
                </p>
                <p className="mt-0.5 text-xs text-[#6b625b]">
                  {formatRupiah(item.unit_price)} × {item.quantity}
                </p>
              </div>
              <p className="text-sm font-semibold text-[#b5532c]">
                {formatRupiah(item.unit_price * item.quantity)}
              </p>
            </div>
          ))}
        </div>

        <dl className="mt-5 space-y-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-[#6b625b]">Subtotal</dt>
            <dd className="font-semibold text-[#281a13]">{formatRupiah(order.subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-[#6b625b]">Ongkir</dt>
            <dd className="font-semibold text-[#281a13]">
              {order.delivery_fee > 0 ? formatRupiah(order.delivery_fee) : 'Gratis'}
            </dd>
          </div>
          <div className="flex justify-between border-t border-[#ded2c1] pt-3">
            <dt className="font-bold text-[#281a13]">Total</dt>
            <dd className="font-serif text-2xl text-[#b5532c]">{formatRupiah(order.total)}</dd>
          </div>
        </dl>

        <div className="mt-6 grid gap-3 border-t border-[#ded2c1] pt-5 text-sm text-[#6b625b] sm:grid-cols-2">
          <p className="flex items-center gap-2">
            {order.fulfillment_type === 'out_of_town' ? (
              <>
                <Globe className="h-4 w-4 shrink-0 text-[#4f6d52]" aria-hidden="true" />
                <span>Order Luar Kota — {order.delivery_address}</span>
              </>
            ) : order.fulfillment_type === 'delivery' ? (
              <>
                <MapPin className="h-4 w-4 shrink-0 text-[#4f6d52]" aria-hidden="true" />
                <span>Himar Delivery — {order.delivery_address}</span>
              </>
            ) : (
              <>
                <Store className="h-4 w-4 shrink-0 text-[#4f6d52]" aria-hidden="true" />
                <span>Ambil di kedai (Tarogong Kidul, Garut)</span>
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
                className="inline-flex items-center gap-1 font-bold text-[#b5532c] underline"
              >
                <MapPin className="h-4 w-4" aria-hidden="true" />
                Buka di Google Maps
              </a>
            </p>
          )}
          {order.midtrans_payment_type && (
            <p>
              Metode bayar: <strong className="text-[#281a13]">{order.midtrans_payment_type}</strong>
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
          className="inline-flex min-h-12 items-center justify-center bg-[#6f8f72] px-6 text-xs font-bold uppercase tracking-[0.1em] text-white transition hover:bg-[#5a745d]"
        >
          Salin Kode Pesanan
        </button>
        <button
          type="button"
          onClick={() => navigate('/menu')}
          className="inline-flex min-h-12 items-center justify-center border border-[#1a110c] px-6 text-xs font-bold uppercase tracking-[0.12em] text-[#1a110c] transition hover:bg-[#1a110c] hover:text-[#fbf7f0]"
        >
          Pesan Lagi
        </button>
      </div>
      </div>
    </div>
  );
}
