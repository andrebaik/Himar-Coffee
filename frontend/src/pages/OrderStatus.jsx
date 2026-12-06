import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  MapPin,
  ReceiptText,
  RefreshCw,
  Store,
  XCircle,
} from 'lucide-react';
import { getOrderStatus } from '../api/orders.js';
import { formatRupiah, formatTanggal } from '../lib/format.js';
import toast from 'react-hot-toast';

const POLL_INTERVAL_MS = 3000;

const STATUS_META = {
  pending: {
    label: 'Menunggu Pembayaran',
    tone: 'border-gold/30 bg-gold/10',
    iconTone: 'bg-gold/20 text-[#8a6414]',
    textTone: 'text-[#8a6414]',
    icon: Clock,
    description:
      'Selesaikan pembayaran lewat popup Midtrans. Halaman ini diperbarui otomatis setelah pembayaran diterima.',
  },
  paid: {
    label: 'Pembayaran Diterima',
    tone: 'border-sage/25 bg-sage/[0.08]',
    iconTone: 'bg-sage text-white',
    textTone: 'text-sage-dark',
    icon: CheckCircle2,
    description:
      'Terima kasih! Pesananmu sedang disiapkan barista. Kami akan menghubungi nomor HP-mu bila ada kendala.',
  },
  failed: {
    label: 'Pembayaran Gagal',
    tone: 'border-terracotta/25 bg-terracotta/5',
    iconTone: 'bg-terracotta/15 text-terracotta',
    textTone: 'text-terracotta-dark',
    icon: XCircle,
    description: 'Pembayaran tidak berhasil atau dibatalkan. Silakan pesan ulang dari halaman menu.',
  },
  expired: {
    label: 'Pesanan Kedaluwarsa',
    tone: 'border-terracotta/25 bg-terracotta/5',
    iconTone: 'bg-terracotta/15 text-terracotta',
    textTone: 'text-terracotta-dark',
    icon: XCircle,
    description: 'Waktu pembayaran habis. Silakan pesan ulang dari halaman menu.',
  },
  cancelled: {
    label: 'Pesanan Dibatalkan',
    tone: 'border-terracotta/25 bg-terracotta/5',
    iconTone: 'bg-terracotta/15 text-terracotta',
    textTone: 'text-terracotta-dark',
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

    const fetchStatus = async () => {
      try {
        const data = await getOrderStatus(code);
        if (!active) return;
        setOrder(data);
        setError(null);

        if (data.status !== 'pending') {
          clearInterval(pollRef.current);
        }
      } catch (err) {
        if (!active) return;
        setError(err?.response?.data?.error?.message || 'Pesanan tidak ditemukan');
        clearInterval(pollRef.current);
      } finally {
        if (active) setIsLoading(false);
      }
    };

    fetchStatus();
    pollRef.current = setInterval(fetchStatus, POLL_INTERVAL_MS);

    return () => {
      active = false;
      clearInterval(pollRef.current);
    };
  }, [code]);

  if (isLoading) {
    return (
      <div className="site-container py-16" aria-busy="true">
        <div className="mx-auto max-w-3xl">
          <div className="shimmer h-44 rounded-[2rem]" />
          <div className="shimmer mt-6 h-64 rounded-[2rem]" />
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="site-container flex flex-col items-center py-24 text-center">
        <span className="flex h-20 w-20 items-center justify-center rounded-3xl bg-terracotta/10">
          <XCircle className="h-9 w-9 text-terracotta" aria-hidden="true" />
        </span>
        <h1 className="mt-6 font-display text-4xl text-espresso">Pesanan tidak ditemukan</h1>
        <p className="mx-auto mt-4 max-w-md text-sm leading-7 text-muted">
          {error || 'Kode pesanan tidak dikenali. Periksa kembali tautanmu.'}
        </p>
        <button type="button" onClick={() => navigate('/menu')} className="btn btn-primary mt-8">
          Kembali ke menu
        </button>
      </div>
    );
  }

  const meta = STATUS_META[order.status] || STATUS_META.pending;
  const StatusIcon = meta.icon;
  const isPaid = order.status === 'paid';
  const isPending = order.status === 'pending';

  return (
    <div className="site-container py-10 md:py-16">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="link-arrow mb-6 text-muted hover:text-espresso"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Kembali
      </button>

      <div className="mx-auto max-w-3xl">
        <div className={`rounded-[2rem] border p-6 md:p-8 ${meta.tone}`} role="status" aria-live="polite">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${meta.iconTone}`}>
              <StatusIcon className="h-7 w-7" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-muted">
                Kode pesanan · {order.order_code}
              </p>
              <h1 className={`mt-2 font-display text-3xl leading-tight md:text-4xl ${meta.textTone}`}>
                {meta.label}
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-espresso-soft">
                {meta.description}
              </p>
              {isPending && (
                <p className="mt-3 inline-flex items-center gap-2 text-xs font-semibold text-espresso-soft">
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  Memeriksa status pembayaran otomatis…
                </p>
              )}
            </div>
          </div>
        </div>

        <section
          aria-label="Detail pesanan"
          className="card mt-6 overflow-hidden"
        >
          <div className="flex flex-col gap-2 border-b border-line bg-cream/60 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="flex items-center gap-2 font-display text-2xl text-espresso">
              <ReceiptText className="h-5 w-5 text-terracotta" aria-hidden="true" />
              Detail pesanan
            </h2>
            <p className="text-xs text-muted">Dibuat {formatTanggal(order.created_at)}</p>
          </div>

          <div className="px-6 py-4">
            <div className="divide-y divide-line/70">
              {order.items.map((item, idx) => (
                <div key={idx} className="flex items-start justify-between gap-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-espresso">
                      {item.name}
                      {item.variant ? ` (${item.variant})` : ''}
                    </p>
                    <p className="mt-0.5 text-xs text-muted">
                      {formatRupiah(item.unit_price)} × {item.quantity}
                    </p>
                  </div>
                  <p className="shrink-0 text-sm font-semibold text-terracotta">
                    {formatRupiah(item.unit_price * item.quantity)}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-line px-6 py-5">
            <dl className="space-y-2.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted">Subtotal</dt>
                <dd className="font-semibold text-espresso">{formatRupiah(order.subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Ongkir</dt>
                <dd className="font-semibold text-espresso">
                  {order.delivery_fee > 0 ? formatRupiah(order.delivery_fee) : 'Gratis'}
                </dd>
              </div>
              <div className="flex items-end justify-between border-t border-line pt-3">
                <dt className="font-semibold text-espresso">Total</dt>
                <dd className="font-display text-2xl text-terracotta">{formatRupiah(order.total)}</dd>
              </div>
            </dl>

            <div className="mt-5 grid gap-3 rounded-2xl bg-cream/60 p-4 text-sm text-muted sm:grid-cols-2">
              <p className="flex items-start gap-2">
                {order.fulfillment_type === 'delivery' ? (
                  <>
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-sage" aria-hidden="true" />
                    <span>Himar Delivery — {order.delivery_address}</span>
                  </>
                ) : (
                  <>
                    <Store className="mt-0.5 h-4 w-4 shrink-0 text-sage" aria-hidden="true" />
                    <span>Ambil di kedai (Tarogong Kidul, Garut)</span>
                  </>
                )}
              </p>
              {order.fulfillment_type === 'delivery' && order.delivery_map_url && (
                <p className="sm:col-span-2">
                  <a
                    href={order.delivery_map_url}
                    target="_blank"
                    rel="noreferrer"
                    className="link-arrow text-terracotta"
                  >
                    <MapPin className="h-4 w-4" aria-hidden="true" />
                    Buka titik lokasi di Google Maps
                  </a>
                </p>
              )}
              {order.midtrans_payment_type && (
                <p>
                  Metode bayar:{' '}
                  <strong className="text-espresso">{order.midtrans_payment_type}</strong>
                </p>
              )}
              {order.note && <p className="sm:col-span-2">Catatan: {order.note}</p>}
            </div>
          </div>
        </section>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
          {isPaid && (
            <button
              type="button"
              onClick={() => toast.success('Pesananmu sedang diproses barista!')}
              className="btn bg-sage text-white hover:bg-sage-dark"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              Pesanan diterima
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate('/menu')}
            className="btn btn-outline"
          >
            Pesan lagi
          </button>
        </div>
      </div>
    </div>
  );
}
