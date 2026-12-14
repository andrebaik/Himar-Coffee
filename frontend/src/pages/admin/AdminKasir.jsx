import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw, Volume2, VolumeX, WifiOff, QrCode, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import AdminLayout from '../../features/admin/AdminLayout.jsx';
import KasirOrderCard from '../../features/admin/kasir/KasirOrderCard.jsx';
import useOrderChime from '../../features/admin/kasir/useOrderChime.js';
import EmptyState from '../../components/EmptyState.jsx';
import { getKasirTag } from '../../features/admin/orderLabels.js';
import { getActiveOrders, updateOrderFulfillment } from '../../api/orders.js';
import { normalizeError } from '../../api/client.js';

const POLL_MS = 10000;
const HIGHLIGHT_MS = 10000;

const COLUMNS = [
  { key: 'waiting', title: 'Baru masuk', statuses: ['waiting'] },
  { key: 'preparing', title: 'Diracik', statuses: ['preparing'] },
  { key: 'ready', title: 'Siap', statuses: ['ready', 'delivering'] },
];

const FILTERS = [
  { key: 'all', label: 'Semua', match: () => true },
  { key: 'dine_in', label: 'Makan di tempat', match: (o) => o.fulfillment_type === 'dine_in' },
  { key: 'pickup', label: 'Ambil', match: (o) => o.fulfillment_type === 'pickup' },
  {
    key: 'ship',
    label: 'Antar',
    match: (o) => o.fulfillment_type === 'delivery' || o.fulfillment_type === 'out_of_town',
  },
];

const statusOf = (order) => order.fulfillment_status || 'waiting';

const newOrderMessage = (fresh) =>
  fresh.length === 1
    ? fresh[0].fulfillment_type === 'dine_in'
      ? `Pesanan baru: ${getKasirTag(fresh[0])}`
      : `Pesanan baru: ${getKasirTag(fresh[0])}, ${fresh[0].customer_name}`
    : `${fresh.length} pesanan baru masuk`;

export default function AdminKasir() {
  const [orders, setOrders] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('all');
  const [tab, setTab] = useState('waiting');
  const [highlighted, setHighlighted] = useState(() => new Set());
  const [busyIds, setBusyIds] = useState(() => new Set());
  const [truncated, setTruncated] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  const chime = useOrderChime();
  const playRef = useRef(chime.play);
  playRef.current = chime.play;

  const mountedRef = useRef(true);
  const inFlightRef = useRef(false);
  const pendingRef = useRef(false);
  const loopRef = useRef(null);
  const mutationRef = useRef(0);
  const seenRef = useRef(null);
  const offsetRef = useRef(0);
  const timersRef = useRef(new Map());

  const highlight = useCallback((ids) => {
    setHighlighted((prev) => new Set([...prev, ...ids]));
    ids.forEach((id) => {
      clearTimeout(timersRef.current.get(id));
      timersRef.current.set(
        id,
        setTimeout(() => {
          timersRef.current.delete(id);
          if (!mountedRef.current) return;
          setHighlighted((prev) => {
            const next = new Set(prev);
            next.delete(id);
            return next;
          });
        }, HIGHLIGHT_MS)
      );
    });
  }, []);

  const fetchOnce = useCallback(async () => {
    const mutationAtStart = mutationRef.current;
    try {
      const data = await getActiveOrders();
      if (!mountedRef.current) return;
      // Buang respons lama bila ada PATCH yang selesai selama fetch berjalan.
      if (mutationRef.current !== mutationAtStart) return;
      const items = data.items || [];
      const serverMs = Date.parse(data.server_time);
      if (!Number.isNaN(serverMs)) offsetRef.current = serverMs - Date.now();

      if (seenRef.current === null) {
        seenRef.current = new Set(items.map((o) => o.id));
      } else {
        const fresh = items.filter((o) => !seenRef.current.has(o.id));
        if (fresh.length > 0) {
          fresh.forEach((o) => seenRef.current.add(o.id));
          highlight(fresh.map((o) => o.id));
          playRef.current();
          toast(newOrderMessage(fresh));
        }
      }
      setOrders(items);
      setTruncated(data.truncated === true);
      setHasError(false);
      setLoaded(true);
      setNow(Date.now());
    } catch {
      if (mountedRef.current) setHasError(true);
    }
  }, [highlight]);

  // Antre maksimal satu fetch tambahan bila permintaan datang saat fetch lain berjalan.
  const fetchActive = useCallback(() => {
    if (inFlightRef.current) {
      pendingRef.current = true;
      return loopRef.current;
    }
    inFlightRef.current = true;
    loopRef.current = (async () => {
      try {
        do {
          pendingRef.current = false;
          await fetchOnce();
        } while (pendingRef.current && mountedRef.current);
      } finally {
        inFlightRef.current = false;
      }
    })();
    return loopRef.current;
  }, [fetchOnce]);

  useEffect(() => {
    mountedRef.current = true;
    const timers = timersRef.current;
    fetchActive();

    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') fetchActive();
    }, POLL_MS);
    const onVisible = () => {
      if (document.visibilityState === 'visible') fetchActive();
    };
    document.addEventListener('visibilitychange', onVisible);
    const clock = setInterval(() => setNow(Date.now()), 30000);

    return () => {
      mountedRef.current = false;
      clearInterval(interval);
      clearInterval(clock);
      document.removeEventListener('visibilitychange', onVisible);
      timers.forEach((t) => clearTimeout(t));
      timers.clear();
    };
  }, [fetchActive]);

  const waitingCount = orders.filter((o) => statusOf(o) === 'waiting').length;

  useEffect(() => {
    const previousTitle = document.title;
    return () => {
      document.title = previousTitle;
    };
  }, []);

  useEffect(() => {
    document.title = waitingCount > 0 ? `(${waitingCount}) Kasir | Himar` : 'Kasir | Himar';
  }, [waitingCount]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchActive();
    if (mountedRef.current) setRefreshing(false);
  };

  const handleAdvance = async (order, nextStatus) => {
    if (busyIds.has(order.id)) return;
    const setBusy = (on) =>
      setBusyIds((prev) => {
        const next = new Set(prev);
        if (on) next.add(order.id);
        else next.delete(order.id);
        return next;
      });
    setBusy(true);
    try {
      const updated = await updateOrderFulfillment(order.id, nextStatus);
      if (!mountedRef.current) return;
      mutationRef.current += 1;
      setOrders((prev) =>
        statusOf(updated) === 'completed'
          ? prev.filter((o) => o.id !== order.id)
          : prev.map((o) => (o.id === order.id ? updated : o))
      );
      fetchActive();
    } catch (err) {
      toast.error(normalizeError(err).message || 'Gagal memperbarui progres pesanan');
    } finally {
      if (mountedRef.current) setBusy(false);
    }
  };

  const filterCounts = useMemo(
    () => Object.fromEntries(FILTERS.map((f) => [f.key, orders.filter(f.match).length])),
    [orders]
  );
  const activeFilter = FILTERS.find((f) => f.key === filter) || FILTERS[0];
  const visible = orders.filter(activeFilter.match);

  const waitMinutes = (order) => {
    const paidMs = Date.parse(order.paid_at || order.created_at);
    if (Number.isNaN(paidMs)) return 0;
    return Math.max(0, Math.floor((now + offsetRef.current - paidMs) / 60000));
  };

  const chimeLabel = !chime.enabled
    ? 'Nyalakan bunyi'
    : chime.blocked
      ? 'Ketuk untuk menyalakan bunyi'
      : 'Bunyi aktif';

  return (
    <AdminLayout
      title="Kasir"
      description="Antrean pesanan yang sudah dibayar. Papan diperbarui otomatis setiap 10 detik."
      meta={
        loaded && (
          <>
            <span className="tabular-nums">{orders.length} pesanan aktif</span>
            {waitingCount > 0 && (
              <span className="inline-flex items-center gap-1.5 font-semibold text-sand">
                <span aria-hidden="true" className="h-1.5 w-1.5 rotate-45 bg-facet" />
                {waitingCount} menunggu diracik
              </span>
            )}
          </>
        )
      }
      actions={
        <>
          <button
            type="button"
            onClick={chime.toggle}
            data-chime-toggle
            aria-pressed={chime.enabled}
            className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition ${
              chime.enabled && !chime.blocked
                ? 'border-facet/45 bg-facet/15 text-facet hover:border-facet'
                : 'border-line-strong bg-crema text-sand hover:border-sand'
            }`}
          >
            {chime.enabled && !chime.blocked ? (
              <Volume2 className="h-4 w-4" aria-hidden="true" />
            ) : (
              <VolumeX className="h-4 w-4" aria-hidden="true" />
            )}
            {chimeLabel}
          </button>
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="btn-ghost min-h-11 px-4 text-sm disabled:opacity-45"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
            Segarkan
          </button>
          <Link to="/adminhimar/meja" className="btn-ghost min-h-11 px-4 text-sm">
            <QrCode className="h-4 w-4" aria-hidden="true" />
            Meja & QR
          </Link>
        </>
      }
    >
      <div className="space-y-6">
        <div
          className="no-scrollbar flex flex-wrap gap-2"
          role="group"
          aria-label="Filter jenis pesanan"
        >
          {FILTERS.map((f) => {
            const active = filter === f.key;
            return (
              <button
                key={f.key}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(f.key)}
                className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors ${
                  active
                    ? 'border-sand bg-sand font-semibold text-roast'
                    : 'border-line-strong bg-crema text-foam hover:border-sand/60 hover:text-sand'
                }`}
              >
                {f.label}
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${
                    active ? 'bg-roast/15 text-roast' : 'bg-roast text-husk'
                  }`}
                >
                  {filterCounts[f.key]}
                </span>
              </button>
            );
          })}
        </div>

        {hasError && (
          <div
            role="alert"
            className="flex items-center gap-3 rounded-2xl border border-sand/45 bg-crema p-4 text-sm font-medium text-sand"
          >
            <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Koneksi terputus. Mencoba lagi otomatis.</span>
          </div>
        )}

        {truncated && (
          <div
            role="status"
            className="flex items-start gap-3 rounded-2xl border border-sand/45 bg-crema p-4 text-sm text-sand"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Hanya 100 pesanan aktif terbaru yang tampil. Selesaikan pesanan lama di{' '}
              <Link to="/adminhimar/orders" className="underline underline-offset-4 hover:text-foam">
                Pesanan masuk
              </Link>
              .
            </span>
          </div>
        )}

        {!loaded && !hasError ? (
          <div className="grid gap-5 lg:grid-cols-3" aria-busy="true">
            <span className="sr-only">Memuat antrean kasir...</span>
            {[1, 2, 3].map((i) => (
              <div key={i} className="skeleton-night h-56 rounded-[var(--radius-card)]" />
            ))}
          </div>
        ) : loaded && orders.length === 0 ? (
          <EmptyState
            title="Belum ada pesanan aktif"
            description="Pesanan yang sudah dibayar pelanggan akan masuk ke papan ini otomatis."
            action={
              <button type="button" onClick={handleRefresh} className="btn-ghost min-h-11 px-5 text-sm">
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Cek ulang sekarang
              </button>
            }
          />
        ) : (
          loaded && (
            <>
              <div
                className="grid grid-cols-3 gap-1 rounded-full border border-line-strong bg-crema p-1 lg:hidden"
                role="tablist"
                aria-label="Kolom papan kasir"
              >
                {COLUMNS.map((col) => {
                  const count = visible.filter((o) => col.statuses.includes(statusOf(o))).length;
                  const active = tab === col.key;
                  return (
                    <button
                      key={col.key}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setTab(col.key)}
                      className={`min-h-11 rounded-full px-2 text-xs font-semibold transition-colors sm:text-sm ${
                        active ? 'bg-sand text-roast' : 'text-foam hover:text-sand'
                      }`}
                    >
                      {col.title}{' '}
                      <span className="tabular-nums opacity-85">({count})</span>
                    </button>
                  );
                })}
              </div>

              <div className="grid items-start gap-5 lg:grid-cols-3">
                {COLUMNS.map((col) => {
                  const list = visible.filter((o) => col.statuses.includes(statusOf(o)));
                  return (
                    <section
                      key={col.key}
                      aria-label={col.title}
                      className={`min-w-0 space-y-3.5 ${tab === col.key ? 'block' : 'hidden'} lg:block`}
                    >
                      <div className="hidden items-center justify-between border-b border-line pb-3 lg:flex">
                        <h2 className="headline text-xl">{col.title}</h2>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums ${
                            list.length > 0 ? 'bg-crema text-sand' : 'bg-crema/60 text-husk'
                          }`}
                        >
                          {list.length}
                        </span>
                      </div>

                      {list.length === 0 ? (
                        <div className="rounded-[var(--radius-card)] border border-dashed border-line px-4 py-10 text-center text-sm text-husk">
                          Belum ada pesanan di kolom ini.
                        </div>
                      ) : (
                        list.map((order) => (
                          <KasirOrderCard
                            key={order.id}
                            order={order}
                            isNew={highlighted.has(order.id)}
                            isBusy={busyIds.has(order.id)}
                            waitMinutes={waitMinutes(order)}
                            onAdvance={handleAdvance}
                          />
                        ))
                      )}
                    </section>
                  );
                })}
              </div>
            </>
          )
        )}
      </div>
    </AdminLayout>
  );
}
