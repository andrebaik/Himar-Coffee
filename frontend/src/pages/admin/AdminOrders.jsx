import React, { useCallback, useEffect, useState } from 'react';
import {
  Search,
  RefreshCw,
  MapPin,
  Store,
  Phone,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Clock,
  CheckCircle2,
  XCircle,
  Coffee,
  Truck,
  PackageCheck,
  AlertTriangle,
  Globe,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import AdminLayout from '../../features/admin/AdminLayout.jsx';
import AdminDialog from '../../features/admin/AdminDialog.jsx';
import DeliverySettingsPanel from '../../features/admin/DeliverySettingsPanel.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import ErrorMessage from '../../components/ErrorMessage.jsx';
import {
  getAdminOrders,
  updateOrderFulfillment,
  cancelAdminOrder,
} from '../../api/orders.js';
import { normalizeError } from '../../api/client.js';
import { getPaymentLabel, getTypeLabel } from '../../features/admin/orderLabels.js';
import { formatRupiah, formatTanggal } from '../../lib/format.js';
import toast from 'react-hot-toast';

const PAYMENT_STATUS_META = {
  paid: {
    label: 'Dibayar',
    className: 'border-facet/35 bg-facet/15 text-facet',
    icon: CheckCircle2,
  },
  pending: {
    label: 'Menunggu bayar',
    className: 'border-sand/35 bg-sand/15 text-sand',
    icon: Clock,
  },
  failed: {
    label: 'Gagal',
    className: 'border-sand/35 bg-sand/15 text-sand',
    icon: XCircle,
  },
  expired: {
    label: 'Kedaluwarsa',
    className: 'border-line-strong bg-roast text-husk',
    icon: XCircle,
  },
  cancelled: {
    label: 'Dibatalkan',
    className: 'border-line-strong bg-roast text-husk',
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

const getFulfillmentLabel = (order, status) =>
  order.fulfillment_type === 'dine_in' && status === 'ready'
    ? 'Siap diantar ke meja'
    : FULFILLMENT_LABELS[status] || status;

const isShippingType = (type) => type === 'delivery' || type === 'out_of_town';

const getTypeIcon = (type) => {
  if (type === 'dine_in') return UtensilsCrossed;
  if (type === 'out_of_town') return Globe;
  if (type === 'delivery') return Truck;
  return Store;
};

const getNextAction = (order) => {
  if (order.status !== 'paid') return null;
  const current = order.fulfillment_status || 'waiting';
  if (current === 'waiting') {
    return { next: 'preparing', label: 'Mulai racik', icon: Coffee };
  }
  if (current === 'preparing') {
    if (order.fulfillment_type === 'out_of_town') {
      return { next: 'delivering', label: 'Kirim ekspedisi', icon: Globe };
    }
    if (order.fulfillment_type === 'dine_in') {
      return { next: 'ready', label: 'Siap diantar', icon: Store };
    }
    return order.fulfillment_type === 'delivery'
      ? { next: 'delivering', label: 'Kirim kurir', icon: Truck }
      : { next: 'ready', label: 'Siap diambil', icon: Store };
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

const selectClass =
  'min-h-12 w-full appearance-none rounded-2xl border border-line-strong bg-roast pl-4 pr-10 text-sm text-foam transition-colors focus:border-sand';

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
    document.title = 'Pesanan masuk | Himar';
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
      toast.success(`Pesanan ${order.order_code}: ${getFulfillmentLabel(order, nextStatus)}`);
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

  const resetFilters = () => {
    setSearchInput('');
    setDebouncedQuery('');
    setStatusFilter('');
    setTypeFilter('');
    setFulfillmentFilter('');
    setPage(1);
  };

  const hasFilter = Boolean(searchInput || statusFilter || typeFilter || fulfillmentFilter);
  const totalPages = Math.ceil(total / limit) || 1;
  const activePaidCount = orders.filter(
    (o) => o.status === 'paid' && (o.fulfillment_status || 'waiting') !== 'completed'
  ).length;

  return (
    <AdminLayout
      title="Pesanan masuk"
      description="Pantau pesanan online Midtrans, cek alamat Himar Delivery, dan perbarui progres dapur."
      meta={
        <>
          <span className="tabular-nums">{total} pesanan sesuai filter</span>
          {activePaidCount > 0 && (
            <span className="inline-flex items-center gap-1.5 font-semibold text-sand">
              <span aria-hidden="true" className="h-1.5 w-1.5 rotate-45 bg-facet" />
              {activePaidCount} pesanan aktif di halaman ini perlu diproses
            </span>
          )}
        </>
      }
      actions={
        <button
          type="button"
          onClick={() => fetchOrders()}
          disabled={loading}
          className="btn-ghost min-h-11 px-4 text-sm disabled:opacity-45"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          Segarkan
        </button>
      }
    >
      <div className="space-y-6">
        <DeliverySettingsPanel />

        {/* Baris pencarian & filter */}
        <section
          aria-label="Filter pesanan"
          className="rounded-[var(--radius-card)] border border-line bg-crema p-4 sm:p-5"
        >
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <div>
              <label htmlFor="admin-order-search" className="block text-xs font-semibold text-foam">
                Cari kode atau pemesan
              </label>
              <div className="relative mt-2">
                <Search
                  className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-husk"
                  aria-hidden="true"
                />
                <input
                  id="admin-order-search"
                  type="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Kode pesanan atau nama"
                  className="min-h-12 w-full rounded-full border border-line-strong bg-roast pl-11 pr-11 text-base text-foam placeholder:text-husk/80 transition-colors focus:border-sand sm:text-sm [&::-webkit-search-cancel-button]:hidden"
                />
                {searchInput && (
                  <button
                    type="button"
                    onClick={() => setSearchInput('')}
                    className="absolute right-0.5 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-husk transition hover:text-sand"
                    aria-label="Hapus pencarian pesanan"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="filter-payment-status" className="block text-xs font-semibold text-foam">
                Status pembayaran
              </label>
              <div className="relative mt-2">
                <select
                  id="filter-payment-status"
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setPage(1);
                  }}
                  className={selectClass}
                >
                  <option value="">Semua pembayaran</option>
                  <option value="paid">Sudah dibayar</option>
                  <option value="pending">Menunggu bayar</option>
                  <option value="expired">Kedaluwarsa</option>
                  <option value="failed">Gagal</option>
                  <option value="cancelled">Dibatalkan</option>
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-husk"
                  aria-hidden="true"
                />
              </div>
            </div>

            <div>
              <label htmlFor="filter-fulfillment-type" className="block text-xs font-semibold text-foam">
                Cara terima
              </label>
              <div className="relative mt-2">
                <select
                  id="filter-fulfillment-type"
                  value={typeFilter}
                  onChange={(e) => {
                    setTypeFilter(e.target.value);
                    setPage(1);
                  }}
                  className={selectClass}
                >
                  <option value="">Semua metode</option>
                  <option value="pickup">Ambil di kedai</option>
                  <option value="delivery">Himar Delivery</option>
                  <option value="out_of_town">Order luar kota</option>
                  <option value="dine_in">Makan di tempat (QR meja)</option>
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-husk"
                  aria-hidden="true"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="filter-fulfillment-progress"
                className="block text-xs font-semibold text-foam"
              >
                Progres dapur
              </label>
              <div className="relative mt-2">
                <select
                  id="filter-fulfillment-progress"
                  value={fulfillmentFilter}
                  onChange={(e) => {
                    setFulfillmentFilter(e.target.value);
                    setPage(1);
                  }}
                  className={selectClass}
                >
                  <option value="">Semua progres</option>
                  <option value="waiting">Antrean dapur</option>
                  <option value="preparing">Sedang diracik</option>
                  <option value="ready">Siap diambil</option>
                  <option value="delivering">Dalam pengantaran</option>
                  <option value="completed">Selesai</option>
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-husk"
                  aria-hidden="true"
                />
              </div>
            </div>
          </div>

          {hasFilter && (
            <div className="mt-4 flex justify-end border-t border-line pt-3">
              <button type="button" onClick={resetFilters} className="link-night min-h-11 text-sm">
                Reset filter
              </button>
            </div>
          )}
        </section>

        {error && !loading && (
          <ErrorMessage tone="night" message={error} onRetry={() => fetchOrders()} />
        )}

        {loading ? (
          <div className="space-y-4" aria-busy="true">
            <span className="sr-only">Memuat daftar pesanan...</span>
            {[1, 2, 3].map((idx) => (
              <div key={idx} className="skeleton-night h-52 rounded-[var(--radius-card)]" />
            ))}
          </div>
        ) : !error && orders.length === 0 ? (
          <EmptyState
            title={hasFilter ? 'Tidak ada pesanan yang cocok' : 'Belum ada pesanan masuk'}
            description={
              hasFilter
                ? 'Ubah kata kunci atau reset filter untuk melihat pesanan lain.'
                : 'Pesanan online yang dibuat pelanggan di web akan langsung muncul di sini.'
            }
            action={
              hasFilter && (
                <button type="button" onClick={resetFilters} className="btn-ghost min-h-11 px-5 text-sm">
                  Tampilkan semua pesanan
                </button>
              )
            }
          />
        ) : (
          !error && (
            <div className="space-y-4">
              {orders.map((order) => {
                const payMeta = PAYMENT_STATUS_META[order.status] || PAYMENT_STATUS_META.pending;
                const PayIcon = payMeta.icon;
                const TypeIcon = getTypeIcon(order.fulfillment_type);
                const isPaid = order.status === 'paid';
                const currentFulfillment = order.fulfillment_status || 'waiting';
                const isActivePaid = isPaid && currentFulfillment !== 'completed';
                const nextAction = getNextAction(order);
                const NextIcon = nextAction?.icon;
                const waUrl = buildCustomerWaUrl(order);
                const isBusy = updatingId === order.id;
                const paymentLabel = getPaymentLabel(order.midtrans_payment_type);

                return (
                  <article
                    key={order.id}
                    className={`overflow-hidden rounded-[var(--radius-card)] border bg-crema transition-colors ${
                      isActivePaid ? 'border-sand/55' : 'border-line'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-crema-high/45 px-5 py-4">
                      <div className="flex flex-wrap items-center gap-2.5">
                        {isActivePaid && (
                          <span
                            aria-hidden="true"
                            className="h-2 w-2 shrink-0 rotate-45 bg-facet"
                          />
                        )}
                        <span className="text-sm font-bold tabular-nums text-foam">
                          {order.order_code}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${payMeta.className}`}
                        >
                          <PayIcon className="h-3.5 w-3.5" aria-hidden="true" />
                          {payMeta.label}
                          {paymentLabel ? ` · ${paymentLabel}` : ''}
                        </span>
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-line-strong bg-roast px-3 py-1 text-xs font-semibold text-sand">
                          <TypeIcon className="h-3.5 w-3.5" aria-hidden="true" />
                          {getTypeLabel(order)}
                        </span>
                      </div>
                      <span className="text-xs tabular-nums text-husk">
                        {formatTanggal(order.created_at)}
                      </span>
                    </div>

                    <div className="grid gap-6 p-5 lg:grid-cols-12">
                      <div className="space-y-3 lg:col-span-4">
                        <p className="text-xs font-medium text-husk">Pelanggan</p>
                        <p className="text-lg font-semibold text-foam [font-stretch:106%]">
                          {order.customer_name}
                        </p>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-husk">
                          <span className="tabular-nums">
                            {order.customer_phone || 'Tanpa nomor HP'}
                          </span>
                          {waUrl && (
                            <a
                              href={waUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-facet underline underline-offset-4 transition hover:text-foam"
                            >
                              <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                              Hubungi WA
                            </a>
                          )}
                        </div>

                        {isShippingType(order.fulfillment_type) && (
                          <div className="border-t border-line pt-3 text-xs leading-6 text-foam">
                            <p className="font-medium text-husk">Alamat pengiriman</p>
                            <p className="mt-1">{order.delivery_address || 'Belum diisi'}</p>
                            {order.delivery_map_url && (
                              <a
                                href={order.delivery_map_url}
                                target="_blank"
                                rel="noreferrer"
                                className="btn-ghost mt-3 min-h-11 px-4 text-xs"
                              >
                                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                                Buka di Google Maps
                              </a>
                            )}
                          </div>
                        )}

                        {order.note && (
                          <div className="rounded-2xl border border-sand/30 bg-roast px-3.5 py-2.5 text-xs leading-6">
                            <span className="font-semibold text-sand">Catatan: </span>
                            <span className="text-foam">{order.note}</span>
                          </div>
                        )}
                      </div>

                      <div className="lg:col-span-5">
                        <p className="text-xs font-medium text-husk">
                          Rincian menu ({Array.isArray(order.items) ? order.items.length : 0} item)
                        </p>
                        <ul className="mt-2 divide-y divide-line border-y border-line text-sm">
                          {(order.items || []).map((item, idx) => (
                            <li
                              key={`${order.id}-item-${idx}`}
                              className="flex items-start justify-between gap-3 py-2.5"
                            >
                              <div className="min-w-0">
                                <p className="font-medium text-foam">
                                  <span className="font-bold tabular-nums text-sand">
                                    {item.quantity}×
                                  </span>{' '}
                                  {item.name}
                                  {item.variant ? (
                                    <span className="text-husk"> ({item.variant})</span>
                                  ) : null}
                                  {item.is_signature && (
                                    <span className="ml-2 inline-flex rounded-full border border-facet/35 bg-facet/15 px-2 py-0.5 text-xs font-semibold text-facet">
                                      Signature
                                    </span>
                                  )}
                                </p>
                              </div>
                              <span className="shrink-0 text-xs font-semibold tabular-nums text-husk">
                                {formatRupiah(item.unit_price * item.quantity)}
                              </span>
                            </li>
                          ))}
                        </ul>

                        <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2 text-xs text-husk">
                          <span className="tabular-nums">
                            Subtotal {formatRupiah(order.subtotal)}
                            {order.delivery_fee > 0
                              ? ` + ongkir ${formatRupiah(order.delivery_fee)}`
                              : ''}
                          </span>
                          <span className="headline text-xl tabular-nums">
                            {formatRupiah(order.total)}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-col justify-between gap-4 border-t border-line pt-4 lg:col-span-3 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
                        {isPaid ? (
                          <div className="space-y-3">
                            <div>
                              <label
                                htmlFor={`fulfillment-select-${order.id}`}
                                className="block text-xs font-medium text-husk"
                              >
                                Progres pemenuhan
                              </label>
                              <div className="relative mt-2">
                                <select
                                  id={`fulfillment-select-${order.id}`}
                                  value={currentFulfillment}
                                  disabled={isBusy}
                                  onChange={(e) =>
                                    handleAdvanceFulfillment(order, e.target.value)
                                  }
                                  className="min-h-11 w-full appearance-none rounded-2xl border border-line-strong bg-roast pl-3.5 pr-9 text-xs font-semibold text-foam transition-colors focus:border-sand disabled:opacity-45"
                                >
                                  {getAllowedFulfillmentOptions(order.fulfillment_type).map(
                                    (opt) => (
                                      <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                      </option>
                                    )
                                  )}
                                </select>
                                <ChevronDown
                                  className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-husk"
                                  aria-hidden="true"
                                />
                              </div>
                            </div>

                            {nextAction ? (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  handleAdvanceFulfillment(order, nextAction.next)
                                }
                                className="btn-sand min-h-11 w-full text-sm disabled:opacity-45"
                              >
                                {NextIcon && <NextIcon className="h-4 w-4" aria-hidden="true" />}
                                {isBusy ? 'Menyimpan...' : nextAction.label}
                              </button>
                            ) : (
                              <div className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-facet/35 bg-facet/15 px-4 text-xs font-semibold text-facet">
                                <PackageCheck className="h-4 w-4" aria-hidden="true" />
                                Pesanan selesai
                              </div>
                            )}
                          </div>
                        ) : order.status === 'pending' ? (
                          <div className="space-y-3">
                            <p className="text-xs leading-5 text-husk">
                              Pembayaran Midtrans belum masuk. Tunggu status berubah menjadi{' '}
                              <span className="font-semibold text-foam">Dibayar</span> sebelum
                              menyiapkan pesanan.
                            </p>
                            <button
                              type="button"
                              onClick={() => setCancellingOrder(order)}
                              className="btn-ghost min-h-11 w-full text-sm"
                            >
                              Batalkan pesanan
                            </button>
                          </div>
                        ) : (
                          <p className="text-xs leading-5 text-husk">
                            Pesanan ini sudah berakhir ({payMeta.label.toLowerCase()}) dan tidak
                            memerlukan tindakan barista.
                          </p>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}

              {totalPages > 1 && (
                <div className="flex items-center justify-between rounded-[var(--radius-card)] border border-line bg-crema px-5 py-3">
                  <span className="text-xs tabular-nums text-husk">
                    Halaman {page} dari {totalPages}
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setPage((value) => Math.max(1, value - 1))}
                      disabled={page <= 1}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line-strong bg-roast text-foam transition hover:border-sand hover:text-sand disabled:opacity-40"
                      aria-label="Halaman sebelumnya"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
                      disabled={page >= totalPages}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line-strong bg-roast text-foam transition hover:border-sand hover:text-sand disabled:opacity-40"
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

      <AdminDialog
        open={Boolean(cancellingOrder)}
        onClose={() => setCancellingOrder(null)}
        title="Batalkan pesanan?"
        icon={AlertTriangle}
        cancelLabel="Kembali"
        confirmLabel={isCancelling ? 'Membatalkan...' : 'Ya, batalkan'}
        busy={isCancelling}
        onConfirm={handleConfirmCancel}
      >
        {cancellingOrder && (
          <p>
            Pesanan <strong className="text-foam">{cancellingOrder.order_code}</strong> atas nama{' '}
            <strong className="text-foam">{cancellingOrder.customer_name}</strong> yang masih
            menunggu pembayaran akan ditandai sebagai dibatalkan.
          </p>
        )}
      </AdminDialog>
    </AdminLayout>
  );
}
