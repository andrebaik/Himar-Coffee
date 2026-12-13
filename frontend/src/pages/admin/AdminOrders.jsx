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
  UtensilsCrossed,
} from 'lucide-react';
import AdminLayout from '../../features/admin/AdminLayout.jsx';
import DeliverySettingsPanel from '../../features/admin/DeliverySettingsPanel.jsx';
import {
  getAdminOrders,
  updateOrderFulfillment,
  cancelAdminOrder,
} from '../../api/orders.js';
import { normalizeError } from '../../api/client.js';
import { getTypeLabel } from '../../features/admin/orderLabels.js';
import { formatRupiah, formatTanggal } from '../../lib/format.js';
import toast from 'react-hot-toast';

const PAYMENT_STATUS_META = {
  paid: {
    label: 'Dibayar',
    className: 'border-facet/60 bg-crema-high text-facet',
    icon: CheckCircle2,
  },
  pending: {
    label: 'Menunggu bayar',
    className: 'border-sand/60 bg-crema-high text-sand',
    icon: Clock,
  },
  failed: {
    label: 'Gagal',
    className: 'border-sand/50 bg-crema-high text-sand',
    icon: XCircle,
  },
  expired: {
    label: 'Kedaluwarsa',
    className: 'border-line-strong bg-crema-high text-husk',
    icon: XCircle,
  },
  cancelled: {
    label: 'Dibatalkan',
    className: 'border-line-strong bg-crema-high text-husk',
    icon: XCircle,
  },
};

const getFulfillmentLabel = (order, status) =>
  order.fulfillment_type === 'dine_in' && status === 'ready'
    ? 'Siap diantar ke meja'
    : FULFILLMENT_LABELS[status] || status;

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
    if (order.fulfillment_type === 'dine_in') {
      return { next: 'ready', label: 'Siap Diantar', icon: Store };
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
  fulfillmentType === 'dine_in'
    ? [
        { value: 'waiting', label: 'Antrean dapur' },
        { value: 'preparing', label: 'Sedang diracik' },
        { value: 'ready', label: 'Siap diantar ke meja' },
        { value: 'completed', label: 'Selesai' },
      ]
    : isShippingType(fulfillmentType)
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
        `Pesanan ${order.order_code} → ${getFulfillmentLabel(order, nextStatus)}`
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
        <div className="flex flex-col gap-5 border-b border-line-strong pb-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="max-w-2xl text-sm leading-7 text-husk">
              Pantau pesanan online Midtrans yang masuk ke barista, buka titik lokasi Himar Delivery, dan perbarui progres pesanan pelanggan.
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-husk">
              <span>{total} pesanan sesuai filter</span>
              {activePaidCount > 0 && (
                <span className="inline-flex items-center gap-1.5 font-bold text-sand">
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
            className="inline-flex min-h-11 items-center justify-center gap-2 border border-sand bg-crema px-4 text-xs font-bold text-foam transition hover:bg-roast-deep hover:text-sand disabled:opacity-50"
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
              className="mb-2 block text-xs font-bold text-foam"
            >
              Cari kode / pemesan
            </label>
            <Search
              className="pointer-events-none absolute bottom-3.5 left-0 h-4 w-4 text-sand"
              aria-hidden="true"
            />
            <input
              id="admin-order-search"
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="HIMAR-... atau nama pemesan"
              className="min-h-11 w-full border-b border-sand bg-transparent pl-7 text-sm placeholder:text-husk/70 focus:border-sand focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="filter-payment-status"
              className="mb-2 block text-xs font-bold text-foam"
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
              className="min-h-11 w-full border border-sand bg-crema px-3 text-sm focus:border-sand focus:outline-none"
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
              className="mb-2 block text-xs font-bold text-foam"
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
              className="min-h-11 w-full border border-sand bg-crema px-3 text-sm focus:border-sand focus:outline-none"
            >
              <option value="">Semua metode</option>
              <option value="pickup">Ambil di kedai (Pickup)</option>
              <option value="delivery">Himar Delivery</option>
              <option value="out_of_town">Order Luar Kota</option>
              <option value="dine_in">Makan di tempat (QR meja)</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-fulfillment-progress"
              className="mb-2 block text-xs font-bold text-foam"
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
              className="min-h-11 w-full border border-sand bg-crema px-3 text-sm focus:border-sand focus:outline-none"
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
            className="border border-sand bg-crema-high p-6 text-sm text-sand"
          >
            <p className="font-semibold">{error}</p>
            <button
              type="button"
              onClick={() => fetchOrders()}
              className="mt-4 inline-flex min-h-10 items-center justify-center bg-sand px-4 text-xs font-bold text-roast transition hover:bg-foam"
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
                className="h-44 animate-pulse border border-line-strong bg-crema-high/70"
              />
            ))}
          </div>
        ) : !error && orders.length === 0 ? (
          <div className="border border-line-strong bg-crema px-6 py-16 text-center">
            <Coffee className="mx-auto h-10 w-10 text-sand/70" aria-hidden="true" />
            <h2 className="mt-4 font-semibold [font-stretch:110%] text-2xl text-foam">Belum ada pesanan masuk</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-husk">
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
                    className={`border bg-crema transition ${
                      isPaid && currentFulfillment !== 'completed'
                        ? 'border-l-4 border-line-strong border-l-sand'
                        : 'border-line-strong'
                    }`}
                  >
                    {/* Header Kartu Pesanan */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line-strong bg-crema-high/55 px-5 py-4">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="font-mono text-sm font-bold tracking-wide text-foam">
                          {order.order_code}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1.5 border px-2.5 py-1 text-xs font-bold ${payMeta.className}`}
                        >
                          <PayIcon className="h-3.5 w-3.5" aria-hidden="true" />
                          {payMeta.label}
                          {order.midtrans_payment_type ? ` · ${order.midtrans_payment_type}` : ''}
                        </span>
                        <span className="inline-flex items-center gap-1.5 border border-facet/40 bg-crema px-2.5 py-1 text-xs font-bold text-facet">
                          {order.fulfillment_type === 'dine_in' ? (
                            <>
                              <UtensilsCrossed className="h-3.5 w-3.5" aria-hidden="true" />
                              {getTypeLabel(order)}
                            </>
                          ) : order.fulfillment_type === 'out_of_town' ? (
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
                      <span className="text-xs text-husk">
                        {formatTanggal(order.created_at)}
                      </span>
                    </div>

                    {/* Isi Kartu Pesanan */}
                    <div className="grid gap-6 p-5 lg:grid-cols-12">
                      {/* Kolom Pelanggan & Alamat */}
                      <div className="space-y-3 lg:col-span-4">
                        <p className="text-xs font-bold text-husk">
                          Pelanggan
                        </p>
                        <p className="font-semibold [font-stretch:110%] text-xl text-foam">{order.customer_name}</p>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-husk">
                          <span>{order.customer_phone || 'Tanpa nomor HP'}</span>
                          {waUrl && (
                            <a
                              href={waUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 font-bold text-facet underline hover:text-foam"
                            >
                              <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                              Hubungi WA
                            </a>
                          )}
                        </div>

                        {isShippingType(order.fulfillment_type) && (
                          <div className="border-t border-line-strong pt-3 text-xs leading-6 text-foam">
                            <p className="text-xs font-bold text-husk">
                              Alamat pengiriman
                            </p>
                            <p className="mt-1">{order.delivery_address || '—'}</p>
                            {order.delivery_map_url && (
                              <a
                                href={order.delivery_map_url}
                                target="_blank"
                                rel="noreferrer"
                                className="mt-2 inline-flex items-center gap-1.5 border border-sand bg-crema-high px-3 py-1.5 text-xs font-bold text-sand transition hover:bg-sand hover:text-roast"
                              >
                                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                                Buka Titik Google Maps
                              </a>
                            )}
                          </div>
                        )}

                        {order.note && (
                          <div className="border-t border-line-strong pt-3 text-xs leading-6">
                            <span className="font-bold text-husk">
                              Catatan:{' '}
                            </span>
                            <span className="text-foam">{order.note}</span>
                          </div>
                        )}
                      </div>

                      {/* Kolom Item & Ringkasan Biaya */}
                      <div className="lg:col-span-5">
                        <p className="text-xs font-bold text-husk">
                          Rincian menu ({Array.isArray(order.items) ? order.items.length : 0} item)
                        </p>
                        <ul className="mt-2 divide-y divide-line-strong border-y border-line-strong text-sm">
                          {(order.items || []).map((item, idx) => (
                            <li
                              key={`${order.id}-item-${idx}`}
                              className="flex items-start justify-between gap-3 py-2.5"
                            >
                              <div className="min-w-0">
                                <p className="font-semibold text-foam">
                                  {item.quantity}× {item.name}
                                  {item.variant ? ` (${item.variant})` : ''}
                                  {item.is_signature && (
                                    <span className="ml-2 inline-block border border-sand/50 px-1.5 py-0.5 text-[0.6rem] font-bold text-sand">
                                      Signature
                                    </span>
                                  )}
                                </p>
                              </div>
                              <span className="shrink-0 text-xs font-semibold text-husk">
                                {formatRupiah(item.unit_price * item.quantity)}
                              </span>
                            </li>
                          ))}
                        </ul>

                        <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2 text-xs text-husk">
                          <span>
                            Subtotal {formatRupiah(order.subtotal)}
                            {order.delivery_fee > 0
                              ? ` + Ongkir ${formatRupiah(order.delivery_fee)}`
                              : ''}
                          </span>
                          <span className="font-semibold [font-stretch:110%] text-lg font-bold text-sand">
                            Total {formatRupiah(order.total)}
                          </span>
                        </div>
                      </div>

                      {/* Kolom Kontrol Progres / Aksi Barista */}
                      <div className="flex flex-col justify-between gap-4 border-t border-line-strong pt-4 lg:col-span-3 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
                        {isPaid ? (
                          <div className="space-y-3">
                            <div>
                              <label
                                htmlFor={`fulfillment-select-${order.id}`}
                                className="block text-xs font-bold text-husk"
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
                                className="mt-2 min-h-11 w-full border border-sand bg-roast px-3 text-xs font-bold text-foam focus:border-sand focus:outline-none disabled:opacity-50"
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
                                className="inline-flex min-h-11 w-full items-center justify-center gap-2 bg-sand px-4 text-xs font-bold text-roast transition hover:bg-foam disabled:opacity-50"
                              >
                                {NextIcon && <NextIcon className="h-4 w-4" aria-hidden="true" />}
                                {isBusy ? 'Menyimpan…' : nextAction.label}
                              </button>
                            ) : (
                              <div className="inline-flex min-h-11 w-full items-center justify-center gap-2 border border-facet/60 bg-crema-high px-4 text-xs font-bold text-facet">
                                <PackageCheck className="h-4 w-4" aria-hidden="true" />
                                Pesanan Selesai
                              </div>
                            )}
                          </div>
                        ) : order.status === 'pending' ? (
                          <div className="space-y-3">
                            <p className="text-xs leading-5 text-husk">
                              Pelanggan belum menyelesaikan pembayaran Midtrans. Jangan siapkan pesanan sebelum status berubah menjadi <strong>Dibayar</strong>.
                            </p>
                            <button
                              type="button"
                              onClick={() => setCancellingOrder(order)}
                              className="inline-flex min-h-11 w-full items-center justify-center border border-sand/60 px-4 text-xs font-bold text-sand transition hover:bg-sand hover:text-roast"
                            >
                              Batalkan Pesanan
                            </button>
                          </div>
                        ) : (
                          <p className="text-xs leading-5 text-husk">
                            Pesanan ini sudah berakhir ({payMeta.label.toLowerCase()}) dan tidak memerlukan tindakan barista.
                          </p>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}

              {totalPages > 1 && (
                <div className="flex items-center justify-between border border-line-strong bg-crema-high px-5 py-4">
                  <span className="text-xs text-husk">
                    Halaman {page} dari {totalPages}
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setPage((value) => Math.max(1, value - 1))}
                      disabled={page <= 1}
                      className="inline-flex min-h-11 min-w-11 items-center justify-center border border-line-strong bg-crema disabled:opacity-40"
                      aria-label="Halaman sebelumnya"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
                      disabled={page >= totalPages}
                      className="inline-flex min-h-11 min-w-11 items-center justify-center border border-line-strong bg-crema disabled:opacity-40"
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-roast-deep/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancel-order-title"
        >
          <div className="w-full max-w-md border border-line-strong bg-crema p-6 md:p-8">
            <div className="flex items-center gap-3 text-sand">
              <AlertTriangle className="h-6 w-6 shrink-0" aria-hidden="true" />
              <h2 id="cancel-order-title" className="font-semibold [font-stretch:110%] text-2xl text-foam">
                Batalkan pesanan?
              </h2>
            </div>
            <p className="mt-4 text-sm leading-6 text-husk">
              Pesanan <strong className="text-foam">{cancellingOrder.order_code}</strong> atas nama{' '}
              <strong className="text-foam">{cancellingOrder.customer_name}</strong> yang masih menunggu pembayaran akan ditandai sebagai dibatalkan.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={isCancelling}
                onClick={() => setCancellingOrder(null)}
                className="inline-flex min-h-11 items-center justify-center border border-line-strong px-4 text-xs font-bold text-foam transition hover:border-sand"
              >
                Kembali
              </button>
              <button
                type="button"
                disabled={isCancelling}
                onClick={handleConfirmCancel}
                className="inline-flex min-h-11 items-center justify-center bg-sand px-5 text-xs font-bold text-roast transition hover:bg-foam disabled:opacity-50"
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
