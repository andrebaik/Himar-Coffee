import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw, Volume2, VolumeX, WifiOff, QrCode, Coffee } from 'lucide-react';
import toast from 'react-hot-toast';
import AdminLayout from '../../features/admin/AdminLayout.jsx';
import KasirOrderCard from '../../features/admin/kasir/KasirOrderCard.jsx';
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
  const pendingRef = useRef(false); // ada permintaan fetch saat satu fetch masih berjalan
  const loopRef = useRef(null);
  const mutationRef = useRef(0); // naik setiap PATCH berhasil, untuk membuang respons lama
  const seenRef = useRef(null); // null sampai muat pertama selesai
  const offsetRef = useRef(0); // server_time dikurangi jam perangkat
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
      // Ada PATCH berhasil selama fetch ini jalan: datanya bisa sudah usang, fetch ulang yang antre menggantikannya.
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

  // Satu fetch pada satu waktu. Permintaan yang datang saat fetch berjalan diantre
  // menjadi tepat satu fetch tambahan; pemanggil menunggu sampai antreannya selesai.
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

  return (
    <AdminLayout title="Kasir">
      <div className="space-y-6">
        <div className="flex flex-col gap-4 border-b border-line-strong pb-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter jenis pesanan">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                aria-pressed={filter === f.key}
                onClick={() => setFilter(f.key)}
                className={`inline-flex min-h-11 items-center gap-2 border px-4 text-xs font-bold transition ${filter === f.key ? 'border-sand bg-sand text-roast' : 'border-line-strong bg-crema text-foam hover:border-sand'}`}
              >
                {f.label}
                <span className="tabular-nums">{filterCounts[f.key]}</span>
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={chime.toggle}
              data-chime-toggle
              aria-pressed={chime.enabled}
              className={`inline-flex min-h-11 items-center gap-2 border px-4 text-xs font-bold transition ${chime.enabled ? 'border-facet/60 bg-crema-high text-facet' : 'border-sand bg-crema text-foam hover:bg-roast-deep hover:text-sand'}`}
            >
              {chime.enabled && !chime.blocked ? (
                <Volume2 className="h-4 w-4" aria-hidden="true" />
              ) : (
                <VolumeX className="h-4 w-4" aria-hidden="true" />
              )}
              {!chime.enabled ? 'Nyalakan bunyi' : chime.blocked ? 'Ketuk untuk menyalakan bunyi' : 'Bunyi aktif'}
            </button>
            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              className="inline-flex min-h-11 items-center gap-2 border border-sand bg-crema px-4 text-xs font-bold text-foam transition hover:bg-roast-deep hover:text-sand disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
              Segarkan
            </button>
            <Link
              to="/adminhimar/meja"
              className="inline-flex min-h-11 items-center gap-2 border border-line-strong px-4 text-xs font-bold text-foam transition hover:border-sand"
            >
              <QrCode className="h-4 w-4" aria-hidden="true" />
              Atur meja & QR
            </Link>
          </div>
        </div>

        {hasError && (
          <div role="alert" className="flex items-center gap-3 border border-sand bg-crema-high p-4 text-sm font-semibold text-sand">
            <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
            Koneksi terputus. Mencoba lagi otomatis.
          </div>
        )}

        {truncated && (
          <div role="status" className="border border-sand bg-crema-high p-4 text-sm font-semibold text-sand">
            Hanya 100 pesanan aktif terbaru yang tampil. Selesaikan pesanan lama di{' '}
            <Link to="/adminhimar/orders" className="underline">
              Pesanan masuk
            </Link>
            .
          </div>
        )}

        {!loaded && !hasError ? (
          <div className="grid gap-4 lg:grid-cols-3" aria-busy="true">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-48 animate-pulse border border-line-strong bg-crema-high/70" />
            ))}
          </div>
        ) : loaded && orders.length === 0 ? (
          <div className="border border-line-strong bg-crema px-6 py-16 text-center">
            <Coffee className="mx-auto h-10 w-10 text-sand/70" aria-hidden="true" />
            <p className="mx-auto mt-4 max-w-md text-sm leading-6 text-husk">
              Belum ada pesanan aktif. Pesanan yang sudah dibayar muncul di sini otomatis.
            </p>
          </div>
        ) : (
          loaded && (
            <>
              <div className="grid grid-cols-3 gap-2 lg:hidden" role="tablist" aria-label="Kolom papan">
                {COLUMNS.map((col) => {
                  const count = visible.filter((o) => col.statuses.includes(statusOf(o))).length;
                  return (
                    <button
                      key={col.key}
                      type="button"
                      role="tab"
                      aria-selected={tab === col.key}
                      onClick={() => setTab(col.key)}
                      className={`min-h-11 border px-2 text-xs font-bold transition ${tab === col.key ? 'border-sand bg-sand text-roast' : 'border-line-strong bg-crema text-foam'}`}
                    >
                      {col.title} <span className="tabular-nums">{count}</span>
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
                      className={`min-w-0 space-y-3 ${tab === col.key ? 'block' : 'hidden'} lg:block`}
                    >
                      <h2 className="hidden items-baseline justify-between border-b border-line-strong pb-2 text-sm font-bold text-foam lg:flex">
                        {col.title}
                        <span className="tabular-nums text-husk">{list.length}</span>
                      </h2>
                      {list.map((order) => (
                        <KasirOrderCard
                          key={order.id}
                          order={order}
                          isNew={highlighted.has(order.id)}
                          isBusy={busyIds.has(order.id)}
                          waitMinutes={waitMinutes(order)}
                          onAdvance={handleAdvance}
                        />
                      ))}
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
