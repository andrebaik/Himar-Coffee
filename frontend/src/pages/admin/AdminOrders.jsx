import React, { useCallback, useEffect, useState } from 'react';
import { Search, RefreshCw, ChevronLeft, ChevronRight, AlertTriangle, X, Trash2 } from 'lucide-react';
import AdminLayout from '../../features/admin/AdminLayout.jsx';
import CountNumber from '../../features/admin/ui/CountNumber.jsx';
import AdminDialog from '../../features/admin/AdminDialog.jsx';
import OrderRow from '../../features/admin/orders/OrderRow.jsx';
import OrderDetail from '../../features/admin/orders/OrderDetail.jsx';
import ErrorMessage from '../../components/ErrorMessage.jsx';
import {
  getAdminOrders,
  updateOrderFulfillment,
  cancelAdminOrder,
  deleteAdminOrder,
  deleteAdminOrders,
} from '../../api/orders.js';
import { normalizeError } from '../../api/client.js';
import toast from 'react-hot-toast';

import { getFulfillmentLabel } from '../../features/admin/orders/orderHelpers.js';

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
  // { mode: 'one', order } | { mode: 'filtered' } | null
  const [deleting, setDeleting] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [selectedId, setSelectedId] = useState(null);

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

  const handleConfirmDelete = async () => {
    if (!deleting || isDeleting) return;
    setIsDeleting(true);
    try {
      if (deleting.mode === 'one') {
        await deleteAdminOrder(deleting.order.id);
        toast.success(`Pesanan ${deleting.order.order_code} dihapus`);
      } else {
        const params = {};
        if (statusFilter) params.status = statusFilter;
        if (typeFilter) params.fulfillment_type = typeFilter;
        if (fulfillmentFilter) params.fulfillment_status = fulfillmentFilter;
        if (debouncedQuery) params.q = debouncedQuery;
        const result = await deleteAdminOrders(params);
        toast.success(`${result.deleted || 0} pesanan dihapus`);
      }
      const lastOnPage = deleting.mode === 'one' && orders.length === 1 && page > 1;
      const resetPage = deleting.mode === 'filtered' && page !== 1;
      setDeleting(null);
      if (lastOnPage) setPage((value) => value - 1);
      else if (resetPage) setPage(1);
      else fetchOrders();
    } catch (err) {
      toast.error(normalizeError(err).message || 'Gagal menghapus riwayat pesanan');
    } finally {
      setIsDeleting(false);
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
  const hasAppliedFilter = Boolean(debouncedQuery || statusFilter || typeFilter || fulfillmentFilter);
  const searchPending = searchInput.trim() !== debouncedQuery;
  const canDelete = !loading && !error && total > 0 && !searchPending;
  const totalPages = Math.ceil(total / limit) || 1;
  const activePaidCount = orders.filter(
    (o) => o.status === 'paid' && (o.fulfillment_status || 'waiting') !== 'completed'
  ).length;

  const selectedOrder = orders.find((o) => o.id === selectedId) || null;

  const filterSelect = (id, label, value, onChange, options) => (
    <div className="shrink-0">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setPage(1);
        }}
        className="adm-select"
      >
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </div>
  );

  return (
    <AdminLayout
      title="Pesanan masuk"
      meta={
        <>
          <span><CountNumber value={total} /> pesanan</span>
          {activePaidCount > 0 && (
            <span className="text-foam">
              <CountNumber value={activePaidCount} /> perlu diproses
            </span>
          )}
        </>
      }
      mobileAction={
        <button
          type="button"
          onClick={() => fetchOrders()}
          disabled={loading}
          className="adm-icon-btn"
          aria-label="Segarkan daftar pesanan"
        >
          <RefreshCw className={`h-5 w-5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
        </button>
      }
      actions={
        <button
          type="button"
          onClick={() => fetchOrders()}
          disabled={loading}
          className="adm-icon-btn hidden lg:inline-flex"
          aria-label="Segarkan daftar pesanan"
          title="Segarkan"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
        </button>
      }
    >
      <div className="space-y-3">
        <div data-order-filters role="search" aria-label="Filter pesanan" className="flex flex-wrap items-center gap-2">
          <div className="relative w-full md:w-auto md:min-w-[11rem] md:flex-1">
            <label htmlFor="admin-order-search" className="sr-only">
              Cari kode atau pemesan
            </label>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-husk" aria-hidden="true" />
            <input
              id="admin-order-search"
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Cari pesanan"
              className="adm-input pl-9 pr-9 [&::-webkit-search-cancel-button]:hidden"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                className="absolute right-0 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center text-husk hover:text-foam"
                aria-label="Hapus pencarian pesanan"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
          <div className="no-scrollbar relative -mx-4 flex w-[calc(100%+2rem)] gap-2 overflow-x-auto px-4 sm:-mx-6 sm:w-[calc(100%+3rem)] sm:px-6 md:contents">
          {filterSelect('filter-payment-status', 'Status pembayaran', statusFilter, setStatusFilter, [
            ['', 'Semua pembayaran'],
            ['paid', 'Sudah dibayar'],
            ['pending', 'Menunggu bayar'],
            ['expired', 'Kedaluwarsa'],
            ['failed', 'Gagal'],
            ['cancelled', 'Dibatalkan'],
          ])}
          {filterSelect('filter-fulfillment-type', 'Cara terima', typeFilter, setTypeFilter, [
            ['', 'Semua cara terima'],
            ['pickup', 'Ambil di kedai'],
            ['delivery', 'Himar Delivery'],
            ['out_of_town', 'Order luar kota'],
            ['dine_in', 'Makan di tempat'],
          ])}
          {filterSelect('filter-fulfillment-progress', 'Progres dapur', fulfillmentFilter, setFulfillmentFilter, [
            ['', 'Semua progres'],
            ['waiting', 'Antrean dapur'],
            ['preparing', 'Sedang diracik'],
            ['ready', 'Siap diambil'],
            ['delivering', 'Dalam pengantaran'],
            ['completed', 'Selesai'],
          ])}
          </div>
          {hasFilter && (
            <button type="button" onClick={resetFilters} className="adm-btn-ghost">
              Reset
            </button>
          )}
          {canDelete && (
            <button
              type="button"
              onClick={() => setDeleting({ mode: 'filtered' })}
              className="adm-btn shrink-0 md:ml-auto"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              {hasAppliedFilter ? 'Hapus yang tampil' : 'Hapus semua'}
            </button>
          )}
        </div>

        {error && !loading && <ErrorMessage tone="night" message={error} onRetry={() => fetchOrders()} />}

        {loading ? (
          <div className="space-y-px border-t border-line" aria-busy="true">
            <span className="sr-only">Memuat daftar pesanan...</span>
            {[1, 2, 3, 4, 5].map((idx) => (
              <div key={idx} className="skeleton-night h-14 rounded-sm" />
            ))}
          </div>
        ) : !error && orders.length === 0 ? (
          <div className="border-t border-line py-16 text-center">
            <p className="font-semibold text-foam">{hasFilter ? 'Tidak ada pesanan yang cocok' : 'Belum ada pesanan masuk'}</p>
            <p className="mt-1 text-sm text-husk">
              {hasFilter ? 'Ubah kata kunci atau reset filter.' : 'Pesanan dari web akan muncul di sini.'}
            </p>
            {hasFilter && (
              <button type="button" onClick={resetFilters} className="adm-btn mt-4">
                Tampilkan semua
              </button>
            )}
          </div>
        ) : (
          !error && (
            <>
              <div className="adm-panel">
              <div data-panel-head className="hidden grid-cols-[8.5rem_minmax(0,1fr)_7rem_7.5rem_9rem] gap-4 border-b border-line-strong px-4 py-2.5 text-xs font-semibold text-husk md:grid">
                <span>Kode</span>
                <span>Pemesan</span>
                <span className="text-right">Total</span>
                <span>Status</span>
                <span className="sr-only">Aksi</span>
              </div>
              <ul className="[&>li:last-child]:border-b-0">
                {orders.map((order) => (
                  <OrderRow
                    key={order.id}
                    order={order}
                    busy={updatingId === order.id}
                    onOpen={(o) => setSelectedId(o.id)}
                    onAdvance={handleAdvanceFulfillment}
                  />
                ))}
              </ul>
              </div>

              {totalPages > 1 && (
                <div className="flex items-center justify-between pt-1">
                  <span className="text-sm tabular-nums text-husk">
                    Halaman {page} dari {totalPages}
                  </span>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => setPage((value) => Math.max(1, value - 1))}
                      disabled={page <= 1}
                      className="adm-icon-btn"
                      aria-label="Halaman sebelumnya"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
                      disabled={page >= totalPages}
                      className="adm-icon-btn"
                      aria-label="Halaman berikutnya"
                    >
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )
        )}
      </div>

      <OrderDetail
        order={selectedOrder}
        open={Boolean(selectedOrder)}
        onOpenChange={(open) => {
          if (!open) setSelectedId(null);
        }}
        busy={Boolean(selectedOrder) && updatingId === selectedOrder?.id}
        onSetStatus={(status) => selectedOrder && handleAdvanceFulfillment(selectedOrder, status)}
        onCancel={() => {
          setCancellingOrder(selectedOrder);
          setSelectedId(null);
        }}
        onDelete={() => {
          setDeleting({ mode: 'one', order: selectedOrder });
          setSelectedId(null);
        }}
      />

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

      <AdminDialog
        open={Boolean(deleting)}
        onClose={() => !isDeleting && setDeleting(null)}
        title={
          deleting?.mode === 'one'
            ? 'Hapus pesanan ini?'
            : hasAppliedFilter
              ? `Hapus ${total} pesanan yang tampil?`
              : `Hapus semua ${total} pesanan?`
        }
        confirmLabel={isDeleting ? 'Menghapus...' : 'Ya, hapus'}
        busy={isDeleting}
        onConfirm={handleConfirmDelete}
      >
        {deleting?.mode === 'one' ? (
          <p>
            Pesanan <strong className="text-foam">{deleting.order.order_code}</strong> atas nama{' '}
            <strong className="text-foam">{deleting.order.customer_name}</strong> akan dihapus permanen
            dari database. Tindakan ini tidak dapat dibatalkan.
          </p>
        ) : (
          <p>
            Sebanyak <strong className="text-foam">{total} pesanan</strong>
            {hasAppliedFilter ? ' yang cocok dengan filter saat ini' : ' (termasuk pesanan yang masih aktif)'} akan
            dihapus permanen dari database. Tindakan ini tidak dapat dibatalkan.
          </p>
        )}
      </AdminDialog>
    </AdminLayout>
  );
}
