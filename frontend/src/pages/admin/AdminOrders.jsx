import React, { useCallback, useEffect, useState } from 'react';
import {
  Search,
  RefreshCw,
  MapPin,
  Store,
  Phone,
  ChevronLeft,
  ChevronRight,
  Clock,
  CheckCircle2,
  XCircle,
  Coffee,
  Truck,
  PackageCheck,
  Sparkles,
  AlertTriangle,
  Globe,
} from 'lucide-react';
import AdminLayout from '../../features/admin/AdminLayout.jsx';
import DeliverySettingsPanel from '../../features/admin/DeliverySettingsPanel.jsx';
import {
  getAdminOrders,
  updateOrderFulfillment,
  cancelAdminOrder,
} from '../../api/orders.js';
import { normalizeError } from '../../api/client.js';
import { formatRupiah, formatTanggal } from '../../lib/format.js';
import toast from 'react-hot-toast';

const PAYMENT_STATUS_META = {
  paid: {
    label: 'Dibayar',
    className: 'border-[#6f8f72]/60 bg-[#f2f6f2] text-[#3f5c42]',
    icon: CheckCircle2,
  },
  pending: {
    label: 'Menunggu bayar',
    className: 'border-[#d9a441]/60 bg-[#fdf6e7] text-[#8a6414]',
    icon: Clock,
  },
  failed: {
    label: 'Gagal',
    className: 'border-[#b5532c]/50 bg-[#fff8f3] text-[#8c3f25]',
    icon: XCircle,
  },
  expired: {
    label: 'Kedaluwarsa',
    className: 'border-[#ded2c1] bg-[#eee5d8] text-[#6b625b]',
    icon: XCircle,
  },
  cancelled: {
    label: 'Dibatalkan',
    className: 'border-[#ded2c1] bg-[#eee5d8] text-[#6b625b]',
    icon: XCircle,
  },
};

const FULFILLMENT_LABELS = {
  waiting: 'Antrean dapur',
  preparing: 'Sedang diracik',
  ready: 'Siap diambil',
  delivering: 'Dalam pengantaran',
  completed: 'Selesai',
};

const isShippingType = (type) => type === 'delivery' || type === 'out_of_town';

const getNextAction = (order) => {
  if (order.status !== 'paid') return null;
  const current = order.fulfillment_status || 'waiting';
  if (current === 'waiting') {
    return { next: 'preparing', label: 'Mulai Racik', icon: Coffee };
  }
  if (current === 'preparing') {
    if (order.fulfillment_type === 'out_of_town') {
      return { next: 'delivering', label: 'Kirim Ekspedisi', icon: Globe };
    }
    return order.fulfillment_type === 'delivery'
      ? { next: 'delivering', label: 'Kirim Kurir', icon: Truck }
      : { next: 'ready', label: 'Siap Diambil', icon: Store };
  }
  if (current === 'ready' || current === 'delivering') {
    return { next: 'completed', label: 'Selesaikan', icon: PackageCheck };
  }
  return null;
};

const getAllowedFulfillmentOptions = (fulfillmentType) =>
  isShippingType(fulfillmentType)
    ? [
        { value: 'waiting', label: 'Antrean dapur' },
        { value: 'preparing', label: 'Sedang diracik' },
        { value: 'delivering', label: 'Dalam pengantaran' },
        { value: 'completed', label: 'Selesai' },
      ]
    : [
        { value: 'waiting', label: 'Antrean dapur' },
        { value: 'preparing', label: 'Sedang diracik' },
        { value: 'ready', label: 'Siap diambil' },
        { value: 'completed', label: 'Selesai' },
      ];

const buildCustomerWaUrl = (order) => {
  const digits = String(order.customer_phone || '').replace(/\D/g, '');
  if (!digits) return null;
  const normalized = digits.startsWith('0')
    ? `62${digits.slice(1)}`
    : digits.startsWith('62')
      ? digits
      : `62${digits}`;
  const greeting = `Halo Kak ${order.customer_name}, kami dari Himar Coffee Garut menginfokan pesanan *${order.order_code}* `;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(greeting)}`;
};

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [fulfillmentFilter, setFulfillmentFilter] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);
  const [cancellingOrder, setCancellingOrder] = useState(null);
  const [isCancelling, setIsCancelling] = useState(false);

  const limit = 15;

  useEffect(() => {
    document.title = 'Pesanan Masuk — Admin Himar Coffee';
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchOrders = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) setLoading(true);
      try {
        const params = { page, limit };
        if (statusFilter) params.status = statusFilter;
        if (typeFilter) params.fulfillment_type = typeFilter;
        if (fulfillmentFilter) params.fulfillment_status = fulfillmentFilter;
        if (debouncedQuery) params.q = debouncedQuery;

        const data = await getAdminOrders(params);
        setOrders(data.items || []);
        setTotal(data.total || 0);
        setError(null);
      } catch (err) {
        const normalized = normalizeError(err);
        if (!silent) {
          setError(normalized.message || 'Gagal memuat daftar pesanan');
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [page, statusFilter, typeFilter, fulfillmentFilter, debouncedQuery]
  );

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  // Penyegaran berkala ringan agar barista melihat pesanan baru tanpa reload manual
  useEffect(() => {
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchOrders({ silent: true });
      }
    }, 15000);
    return () => clearInterval(interval);
  }, [fetchOrders]);

  const handleAdvanceFulfillment = async (order, nextStatus) => {
    if (updatingId) return;
    setUpdatingId(order.id);
    try {
      const updated = await updateOrderFulfillment(order.id, nextStatus);
      setOrders((prev) => prev.map((item) => (item.id === order.id ? updated : item)));
      toast.success(
        `Pesanan ${order.order_code} → ${FULFILLMENT_LABELS[nextStatus] || nextStatus}`
      );
    } catch (err) {
      toast.error(normalizeError(err).message || 'Gagal memperbarui progres pesanan');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancellingOrder || isCancelling) return;
    setIsCancelling(true);
    try {
      const updated = await cancelAdminOrder(cancellingOrder.id);
      setOrders((prev) => prev.map((item) => (item.id === cancellingOrder.id ? updated : item)));
      toast.success(`Pesanan ${cancellingOrder.order_code} berhasil dibatalkan`);
      setCancellingOrder(null);
    } catch (err) {
      toast.error(normalizeError(err).message || 'Gagal membatalkan pesanan');
    } finally {
      setIsCancelling(false);
    }
  };

  const totalPages = Math.ceil(total / limit) || 1;
  const activePaidCount = orders.filter(
    (o) => o.status === 'paid' && (o.fulfillment_status || 'waiting') !== 'completed'
  ).length;

  return (
    <AdminLayout title="Pesanan masuk">
      <div className="space-y-8">
        <div className="flex flex-col gap-5 border-b border-[#ded2c1] pb-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="max-w-2xl text-sm leading-7 text-[#6b625b]">
              Pantau pesanan online Midtrans yang masuk ke barista, buka titik lokasi Himar Delivery, dan perbarui progres pesanan pelanggan.
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-[#6b625b]">
              <span>{total} pesanan sesuai filter</span>
              {activePaidCount > 0 && (
                <span className="inline-flex items-center gap-1.5 font-bold text-[#b5532c]">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  {activePaidCount} pesanan aktif di halaman ini perlu diproses
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => fetchOrders()}
            disabled={loading}
            className="inline-flex min-h-11 items-center justify-center gap-2 border border-[#281a13] bg-[#fffdf8] px-4 text-xs font-bold uppercase tracking-[0.1em] text-[#281a13] transition hover:bg-[#281a13] hover:text-white disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            Segarkan
          </button>
        </div>

        <DeliverySettingsPanel />

        {/* Baris Pencarian & Filter */}
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div className="relative">
            <label
              htmlFor="admin-order-search"
              className="mb-2 block text-[0.65rem] font-bold uppercase tracking-[0.12em] text-[#281a13]"
            >
              Cari kode / pemesan
            </label>
            <Search
              className="pointer-events-none absolute bottom-3.5 left-0 h-4 w-4 text-[#b5532c]"
              aria-hidden="true"
            />
            <input
              id="admin-order-search"
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="HIMAR-... atau nama pemesan"
              className="min-h-11 w-full border-b border-[#281a13] bg-transparent pl-7 text-sm placeholder:text-[#6b625b]/70 focus:border-[#b5532c] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="filter-payment-status"
              className="mb-2 block text-[0.65rem] font-bold uppercase tracking-[0.12em] text-[#281a13]"
            >
              Status pembayaran
            </label>
            <select
              id="filter-payment-status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="min-h-11 w-full border border-[#281a13] bg-[#fffdf8] px-3 text-sm focus:border-[#b5532c] focus:outline-none"
            >
              <option value="">Semua pembayaran</option>
              <option value="paid">Sudah dibayar (Paid)</option>
              <option value="pending">Menunggu bayar (Pending)</option>
              <option value="expired">Kedaluwarsa</option>
              <option value="failed">Gagal</option>
              <option value="cancelled">Dibatalkan</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-fulfillment-type"
              className="mb-2 block text-[0.65rem] font-bold uppercase tracking-[0.12em] text-[#281a13]"
            >
              Metode pemenuhan
            </label>
            <select
              id="filter-fulfillment-type"
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setPage(1);
              }}
              className="min-h-11 w-full border border-[#281a13] bg-[#fffdf8] px-3 text-sm focus:border-[#b5532c] focus:outline-none"
            >
              <option value="">Semua metode</option>
              <option value="pickup">Ambil di kedai (Pickup)</option>
              <option value="delivery">Himar Delivery</option>
              <option value="out_of_town">Order Luar Kota</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-fulfillment-progress"
              className="mb-2 block text-[0.65rem] font-bold uppercase tracking-[0.12em] text-[#281a13]"
            >
              Progres dapur
            </label>
            <select
              id="filter-fulfillment-progress"
              value={fulfillmentFilter}
              onChange={(e) => {
                setFulfillmentFilter(e.target.value);
                setPage(1);
              }}
              className="min-h-11 w-full border border-[#281a13] bg-[#fffdf8] px-3 text-sm focus:border-[#b5532c] focus:outline-none"
            >
              <option value="">Semua progres</option>
              <option value="waiting">Antrean dapur</option>
              <option value="preparing">Sedang diracik</option>
              <option value="ready">Siap diambil</option>
              <option value="delivering">Dalam pengantaran</option>
              <option value="completed">Selesai</option>
            </select>
          </div>
        </div>

        {/* Status Error */}
        {error && !loading && (
          <div
            role="alert"
            className="border border-[#b5532c] bg-[#fff8f3] p-6 text-sm text-[#8c3f25]"
          >
            <p className="font-semibold">{error}</p>
            <button
              type="button"
              onClick={() => fetchOrders()}
              className="mt-4 inline-flex min-h-10 items-center justify-center bg-[#b5532c] px-4 text-xs font-bold uppercase tracking-[0.1em] text-white transition hover:bg-[#8c3f25]"
            >
              Coba lagi
            </button>
          </div>
        )}

        {/* Daftar Pesanan */}
        {loading ? (
          <div className="space-y-4" aria-busy="true">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-44 animate-pulse border border-[#ded2c1] bg-[#eee5d8]/70"
              />
            ))}
          </div>
        ) : !error && orders.length === 0 ? (
          <div className="border border-[#ded2c1] bg-[#fffdf8] px-6 py-16 text-center">
            <Coffee className="mx-auto h-10 w-10 text-[#b5532c]/70" aria-hidden="true" />
            <h2 className="mt-4 font-serif text-2xl text-[#281a13]">Belum ada pesanan masuk</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#6b625b]">
              Pesanan online yang dibuat pelanggan lewat website akan langsung muncul di sini.
            </p>
          </div>
        ) : (
          !error && (
            <div className="space-y-4">
              {orders.map((order) => {
                const payMeta = PAYMENT_STATUS_META[order.status] || PAYMENT_STATUS_META.pending;
                const PayIcon = payMeta.icon;
                const isPaid = order.status === 'paid';
                const currentFulfillment = order.fulfillment_status || 'waiting';
                const nextAction = getNextAction(order);
                const NextIcon = nextAction?.icon;
                const waUrl = buildCustomerWaUrl(order);
                const isBusy = updatingId === order.id;

                return (
                  <article
                    key={order.id}
                    className={`border bg-[#fffdf8] transition ${
                      isPaid && currentFulfillment !== 'completed'
                        ? 'border-l-4 border-[#ded2c1] border-l-[#b5532c]'
                        : 'border-[#ded2c1]'
                    }`}
                  >
                    {/* Header Kartu Pesanan */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ded2c1] bg-[#eee5d8]/55 px-5 py-4">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="font-mono text-sm font-bold tracking-wide text-[#281a13]">
                          {order.order_code}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1.5 border px-2.5 py-1 text-[0.65rem] font-bold uppercase tracking-[0.08em] ${payMeta.className}`}
                        >
                          <PayIcon className="h-3.5 w-3.5" aria-hidden="true" />
                          {payMeta.label}
                          {order.midtrans_payment_type ? ` · ${order.midtrans_payment_type}` : ''}
                        </span>
                        <span className="inline-flex items-center gap-1.5 border border-[#4f6d52]/40 bg-[#fffdf8] px-2.5 py-1 text-[0.65rem] font-bold uppercase tracking-[0.08em] text-[#4f6d52]">
                          {order.fulfillment_type === 'out_of_town' ? (
                            <>
                              <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                              Order Luar Kota
                            </>
                          ) : order.fulfillment_type === 'delivery' ? (
                            <>
                              <Truck className="h-3.5 w-3.5" aria-hidden="true" />
                              Himar Delivery
                            </>
                          ) : (
                            <>
                              <Store className="h-3.5 w-3.5" aria-hidden="true" />
                              Ambil di kedai
                            </>
                          )}
                        </span>
                      </div>
                      <span className="text-xs text-[#6b625b]">
                        {formatTanggal(order.created_at)}
                      </span>
                    </div>

                    {/* Isi Kartu Pesanan */}
                    <div className="grid gap-6 p-5 lg:grid-cols-12">
                      {/* Kolom Pelanggan & Alamat */}
                      <div className="space-y-3 lg:col-span-4">
                        <p className="text-[0.65rem] font-bold uppercase tracking-[0.12em] text-[#6b625b]">
                          Pelanggan
                        </p>
                        <p className="font-serif text-xl text-[#281a13]">{order.customer_name}</p>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-[#6b625b]">
                          <span>{order.customer_phone}</span>
                          {waUrl && (
                            <a
                              href={waUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 font-bold text-[#4f6d52] underline hover:text-[#281a13]"
                            >
                              <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                              Hubungi WA
                            </a>
                          )}
                        </div>

                        {isShippingType(order.fulfillment_type) && (
                          <div className="border-t border-[#ded2c1] pt-3 text-xs leading-6 text-[#281a13]">
                            <p className="text-[0.65rem] font-bold uppercase tracking-[0.12em] text-[#6b625b]">
                              Alamat pengiriman
                            </p>
                            <p className="mt-1">{order.delivery_address || '—'}</p>
                            {order.delivery_map_url && (
                              <a
                                href={order.delivery_map_url}
                                target="_blank"
                                rel="noreferrer"
                                className="mt-2 inline-flex items-center gap-1.5 border border-[#b5532c] bg-[#fff8f3] px-3 py-1.5 text-[0.68rem] font-bold uppercase tracking-[0.08em] text-[#b5532c] transition hover:bg-[#b5532c] hover:text-white"
                              >
                                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                                Buka Titik Google Maps
                              </a>
                            )}
                          </div>
                        )}

                        {order.note && (
                          <div className="border-t border-[#ded2c1] pt-3 text-xs leading-6">
                            <span className="font-bold uppercase tracking-[0.08em] text-[#6b625b]">
                              Catatan:{' '}
                            </span>
                            <span className="text-[#281a13]">{order.note}</span>
                          </div>
                        )}
                      </div>

                      {/* Kolom Item & Ringkasan Biaya */}
                      <div className="lg:col-span-5">
                        <p className="text-[0.65rem] font-bold uppercase tracking-[0.12em] text-[#6b625b]">
                          Rincian menu ({Array.isArray(order.items) ? order.items.length : 0} item)
                        </p>
                        <ul className="mt-2 divide-y divide-[#ded2c1] border-y border-[#ded2c1] text-sm">
                          {(order.items || []).map((item, idx) => (
                            <li
                              key={`${order.id}-item-${idx}`}
                              className="flex items-start justify-between gap-3 py-2.5"
                            >
                              <div className="min-w-0">
                                <p className="font-semibold text-[#281a13]">
                                  {item.quantity}× {item.name}
                                  {item.variant ? ` (${item.variant})` : ''}
                                  {item.is_signature && (
                                    <span className="ml-2 inline-block border border-[#b5532c]/50 px-1.5 py-0.5 text-[0.6rem] font-bold uppercase tracking-[0.08em] text-[#b5532c]">
                                      Signature
                                    </span>
                                  )}
                                </p>
                              </div>
                              <span className="shrink-0 text-xs font-semibold text-[#6b625b]">
                                {formatRupiah(item.unit_price * item.quantity)}
                              </span>
                            </li>
                          ))}
                        </ul>

                        <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2 text-xs text-[#6b625b]">
                          <span>
                            Subtotal {formatRupiah(order.subtotal)}
                            {order.delivery_fee > 0
                              ? ` + Ongkir ${formatRupiah(order.delivery_fee)}`
                              : ''}
                          </span>
                          <span className="font-serif text-lg font-bold text-[#b5532c]">
                            Total {formatRupiah(order.total)}
                          </span>
                        </div>
                      </div>

                      {/* Kolom Kontrol Progres / Aksi Barista */}
                      <div className="flex flex-col justify-between gap-4 border-t border-[#ded2c1] pt-4 lg:col-span-3 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
                        {isPaid ? (
                          <div className="space-y-3">
                            <div>
                              <label
                                htmlFor={`fulfillment-select-${order.id}`}
                                className="block text-[0.65rem] font-bold uppercase tracking-[0.12em] text-[#6b625b]"
                              >
                                Progres pemenuhan
                              </label>
                              <select
                                id={`fulfillment-select-${order.id}`}
                                value={currentFulfillment}
                                disabled={isBusy}
                                onChange={(e) =>
                                  handleAdvanceFulfillment(order, e.target.value)
                                }
                                className="mt-2 min-h-11 w-full border border-[#281a13] bg-[#f7f2e9] px-3 text-xs font-bold uppercase tracking-[0.06em] text-[#281a13] focus:border-[#b5532c] focus:outline-none disabled:opacity-50"
                              >
                                {getAllowedFulfillmentOptions(order.fulfillment_type).map(
                                  (opt) => (
                                    <option key={opt.value} value={opt.value}>
                                      {opt.label}
                                    </option>
                                  )
                                )}
                              </select>
                            </div>

                            {nextAction ? (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  handleAdvanceFulfillment(order, nextAction.next)
                                }
                                className="inline-flex min-h-11 w-full items-center justify-center gap-2 bg-[#b5532c] px-4 text-xs font-bold uppercase tracking-[0.1em] text-white transition hover:bg-[#8c3f25] disabled:opacity-50"
                              >
                                {NextIcon && <NextIcon className="h-4 w-4" aria-hidden="true" />}
                                {isBusy ? 'Menyimpan…' : nextAction.label}
                              </button>
                            ) : (
                              <div className="inline-flex min-h-11 w-full items-center justify-center gap-2 border border-[#6f8f72]/60 bg-[#f2f6f2] px-4 text-xs font-bold uppercase tracking-[0.1em] text-[#3f5c42]">
                                <PackageCheck className="h-4 w-4" aria-hidden="true" />
                                Pesanan Selesai
                              </div>
                            )}
                          </div>
                        ) : order.status === 'pending' ? (
                          <div className="space-y-3">
                            <p className="text-xs leading-5 text-[#6b625b]">
                              Pelanggan belum menyelesaikan pembayaran Midtrans. Jangan siapkan pesanan sebelum status berubah menjadi <strong>Dibayar</strong>.
                            </p>
                            <button
                              type="button"
                              onClick={() => setCancellingOrder(order)}
                              className="inline-flex min-h-11 w-full items-center justify-center border border-[#b5532c]/60 px-4 text-xs font-bold uppercase tracking-[0.1em] text-[#8c3f25] transition hover:bg-[#b5532c] hover:text-white"
                            >
                              Batalkan Pesanan
                            </button>
                          </div>
                        ) : (
                          <p className="text-xs leading-5 text-[#6b625b]">
                            Pesanan ini sudah berakhir ({payMeta.label.toLowerCase()}) dan tidak memerlukan tindakan barista.
                          </p>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}

              {totalPages > 1 && (
                <div className="flex items-center justify-between border border-[#ded2c1] bg-[#eee5d8] px-5 py-4">
                  <span className="text-xs text-[#6b625b]">
                    Halaman {page} dari {totalPages}
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setPage((value) => Math.max(1, value - 1))}
                      disabled={page <= 1}
                      className="inline-flex min-h-11 min-w-11 items-center justify-center border border-[#ded2c1] bg-[#fffdf8] disabled:opacity-40"
                      aria-label="Halaman sebelumnya"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
                      disabled={page >= totalPages}
                      className="inline-flex min-h-11 min-w-11 items-center justify-center border border-[#ded2c1] bg-[#fffdf8] disabled:opacity-40"
                      aria-label="Halaman berikutnya"
                    >
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )
        )}
      </div>

      {/* Modal Konfirmasi Pembatalan Pesanan Pending */}
      {cancellingOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#281a13]/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancel-order-title"
        >
          <div className="w-full max-w-md border border-[#ded2c1] bg-[#fffdf8] p-6 md:p-8">
            <div className="flex items-center gap-3 text-[#b5532c]">
              <AlertTriangle className="h-6 w-6 shrink-0" aria-hidden="true" />
              <h2 id="cancel-order-title" className="font-serif text-2xl text-[#281a13]">
                Batalkan pesanan?
              </h2>
            </div>
            <p className="mt-4 text-sm leading-6 text-[#6b625b]">
              Pesanan <strong className="text-[#281a13]">{cancellingOrder.order_code}</strong> atas nama{' '}
              <strong className="text-[#281a13]">{cancellingOrder.customer_name}</strong> yang masih menunggu pembayaran akan ditandai sebagai dibatalkan.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={isCancelling}
                onClick={() => setCancellingOrder(null)}
                className="inline-flex min-h-11 items-center justify-center border border-[#ded2c1] px-4 text-xs font-bold uppercase tracking-[0.1em] text-[#281a13] transition hover:border-[#281a13]"
              >
                Kembali
              </button>
              <button
                type="button"
                disabled={isCancelling}
                onClick={handleConfirmCancel}
                className="inline-flex min-h-11 items-center justify-center bg-[#b5532c] px-5 text-xs font-bold uppercase tracking-[0.1em] text-white transition hover:bg-[#8c3f25] disabled:opacity-50"
              >
                {isCancelling ? 'Membatalkan…' : 'Ya, Batalkan'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
