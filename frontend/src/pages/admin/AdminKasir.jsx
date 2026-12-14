import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw, Volume2, VolumeX, WifiOff, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import AdminLayout from '../../features/admin/AdminLayout.jsx';
import KasirOrderCard from '../../features/admin/kasir/KasirOrderCard.jsx';
import AdmSegmented from '../../features/admin/ui/AdmSegmented.jsx';
import CountNumber from '../../features/admin/ui/CountNumber.jsx';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import useOrderChime from '../../features/admin/kasir/useOrderChime.js';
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
  const reduceMotion = useReducedMotion();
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
      meta={
        loaded && (
          <>
            <span><CountNumber value={orders.length} /> aktif</span>
            {waitingCount > 0 && (
              <span className="text-foam">
                <CountNumber value={waitingCount} /> menunggu diracik
              </span>
            )}
          </>
        )
      }
      mobileAction={
        <>
          <button
            type="button"
            onClick={chime.toggle}
            data-chime-toggle
            aria-pressed={chime.enabled}
            aria-label={chimeLabel}
            title={chimeLabel}
            className={`adm-icon-btn ${chime.enabled && !chime.blocked ? 'text-facet' : chime.enabled ? 'text-bara' : ''}`}
          >
            {chime.enabled && !chime.blocked ? (
              <Volume2 className="h-5 w-5" aria-hidden="true" />
            ) : (
              <VolumeX className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="adm-icon-btn"
            aria-label="Segarkan papan kasir"
          >
            <RefreshCw className={`h-5 w-5 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
          </button>
        </>
      }
      actions={
        <div className="hidden items-center gap-2 lg:flex">
          <button
            type="button"
            onClick={chime.toggle}
            data-chime-toggle
            aria-pressed={chime.enabled}
            className={`adm-btn ${chime.enabled && !chime.blocked ? 'border-facet/50 text-facet' : chime.enabled ? 'border-bara/60 text-bara' : ''}`}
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
            className="adm-icon-btn"
            aria-label="Segarkan papan kasir"
            title="Segarkan"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        <AdmSegmented
          ariaLabel="Filter jenis pesanan"
          value={filter}
          onChange={setFilter}
          items={FILTERS.map((f) => ({ value: f.key, label: f.label, count: filterCounts[f.key] }))}
        />

        {hasError && (
          <p role="alert" className="flex items-center gap-2 border-l-2 border-bara pl-3 text-sm text-bara">
            <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
            Koneksi terputus. Mencoba lagi otomatis.
          </p>
        )}

        {truncated && (
          <p role="status" className="flex items-start gap-2 border-l-2 border-bara pl-3 text-sm text-bara">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Hanya 100 pesanan aktif terbaru yang tampil. Selesaikan pesanan lama di{' '}
              <Link to="/adminhimar/orders" className="underline underline-offset-4 hover:text-foam">
                Pesanan masuk
              </Link>
              .
            </span>
          </p>
        )}

        {!loaded && !hasError ? (
          <div className="grid gap-4 lg:grid-cols-3" aria-busy="true">
            <span className="sr-only">Memuat antrean kasir...</span>
            {[1, 2, 3].map((i) => (
              <div key={i} className="skeleton-night h-48 rounded-lg" />
            ))}
          </div>
        ) : loaded && orders.length === 0 ? (
          <div className="border-t border-line py-16 text-center">
            <p className="font-semibold text-foam">Belum ada pesanan aktif</p>
            <p className="mt-1 text-sm text-husk">Pesanan yang sudah dibayar masuk ke sini otomatis.</p>
            <button type="button" onClick={handleRefresh} className="adm-btn mt-4">
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Cek ulang
            </button>
          </div>
        ) : (
          loaded && (
            <>
              <AdmSegmented
                role="tablist"
                ariaLabel="Kolom papan kasir"
                className="grid w-full grid-cols-3 lg:hidden"
                buttonClassName="justify-center"
                value={tab}
                onChange={setTab}
                items={COLUMNS.map((col) => ({
                  value: col.key,
                  label: col.title,
                  count: visible.filter((o) => col.statuses.includes(statusOf(o))).length,
                }))}
              />

              <div className="grid items-start gap-4 lg:grid-cols-3">
                {COLUMNS.map((col) => {
                  const list = visible.filter((o) => col.statuses.includes(statusOf(o)));
                  return (
                    <section
                      key={col.key}
                      data-kasir-col={col.key}
                      aria-label={col.title}
                      className={`min-w-0 ${tab === col.key ? 'block' : 'hidden'} lg:block`}
                    >
                      <div className="mb-3 hidden items-baseline justify-between border-b border-line pb-2 lg:flex">
                        <h2 className="text-base font-semibold text-foam">{col.title}</h2>
                        <CountNumber value={list.length} className="text-sm text-husk" />
                      </div>
                      {list.length === 0 ? (
                        <p className="py-6 text-center text-sm text-husk">Kosong</p>
                      ) : (
                        <div className="space-y-3">
                          <AnimatePresence initial={false}>
                            {list.map((order) => (
                              <motion.div
                                key={order.id}
                                layout={reduceMotion ? false : 'position'}
                                initial={reduceMotion ? false : { opacity: 0, y: -8 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={reduceMotion ? undefined : { opacity: 0, transition: { duration: 0.12 } }}
                                transition={{ duration: 0.2, ease: 'easeOut' }}
                              >
                                <KasirOrderCard
                                  order={order}
                                  isNew={highlighted.has(order.id)}
                                  isBusy={busyIds.has(order.id)}
                                  waitMinutes={waitMinutes(order)}
                                  onAdvance={handleAdvance}
                                />
                              </motion.div>
                            ))}
                          </AnimatePresence>
                        </div>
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
