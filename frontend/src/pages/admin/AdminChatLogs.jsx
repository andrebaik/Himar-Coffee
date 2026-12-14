import React, { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import client, { normalizeError } from '../../api/client.js';
import AdminLayout from '../../features/admin/AdminLayout.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import ErrorMessage from '../../components/ErrorMessage.jsx';
import { formatTanggal } from '../../lib/format.js';
import toast from 'react-hot-toast';

const INTENT_OPTIONS = [
  { value: '', label: 'Semua' },
  { value: 'tanya_menu', label: 'Tanya menu' },
  { value: 'tanya_event', label: 'Tanya event' },
  { value: 'tanya_promo', label: 'Tanya promo' },
  { value: 'pemesanan', label: 'Pemesanan' },
  { value: 'keluhan', label: 'Keluhan' },
  { value: 'di_luar_konteks', label: 'Di luar konteks' },
];

const INTENT_MAP = Object.fromEntries(
  INTENT_OPTIONS.filter((opt) => opt.value).map((opt) => [opt.value, opt.label])
);

const formatIntentLabel = (raw) => {
  if (!raw) return 'Belum diklasifikasikan';
  if (INTENT_MAP[raw]) return INTENT_MAP[raw];
  const cleaned = String(raw).replace(/_/g, ' ').trim();
  return cleaned ? cleaned.charAt(0).toUpperCase() + cleaned.slice(1) : 'Belum diklasifikasikan';
};

export default function AdminChatLogs() {
  const [logs, setLogs] = useState([]);
  const [intent, setIntent] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const limit = 20;

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = { page, limit };
      if (intent) params.intent = intent;
      const res = await client.get('/admin/chat-logs', { params });
      const data = res.data.data;
      setLogs(data.items || []);
      setTotal(data.total || 0);
    } catch (err) {
      const msg = normalizeError(err).message || 'Gagal memuat riwayat chat';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [page, intent]);

  useEffect(() => {
    document.title = 'Riwayat chat | Himar';
    fetchLogs();
  }, [fetchLogs]);

  const totalPages = Math.ceil(total / limit) || 1;

  return (
    <AdminLayout
      title="Riwayat chat"
      description="Baca pertanyaan pelanggan ke Tanya barista untuk melihat menu atau info yang perlu diperjelas."
      meta={!loading && !error && <span className="tabular-nums">{total} interaksi tercatat</span>}
      actions={
        <button
          type="button"
          onClick={fetchLogs}
          disabled={loading}
          className="btn-ghost min-h-11 px-4 text-sm disabled:opacity-45"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          Segarkan
        </button>
      }
    >
      <div className="space-y-6">
        <div
          role="group"
          aria-label="Filter intent percakapan"
          className="no-scrollbar flex flex-wrap gap-2"
        >
          {INTENT_OPTIONS.map((opt) => {
            const active = intent === opt.value;
            return (
              <button
                key={opt.value || 'all'}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setIntent(opt.value);
                  setPage(1);
                }}
                className={`min-h-11 rounded-full border px-4 text-sm font-medium transition-colors ${
                  active
                    ? 'border-sand bg-sand font-semibold text-roast'
                    : 'border-line-strong bg-crema text-foam hover:border-sand/60 hover:text-sand'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {error && !loading ? (
          <ErrorMessage tone="night" message={error} onRetry={fetchLogs} />
        ) : loading ? (
          <div className="space-y-4" aria-busy="true">
            <span className="sr-only">Memuat riwayat percakapan...</span>
            {[1, 2, 3].map((idx) => (
              <div key={idx} className="skeleton-night h-40 rounded-[var(--radius-card)]" />
            ))}
          </div>
        ) : logs.length === 0 ? (
          <EmptyState
            title="Belum ada riwayat chat"
            description={
              intent
                ? `Belum ada percakapan untuk kategori ${formatIntentLabel(intent).toLowerCase()}.`
                : 'Percakapan pelanggan lewat Tanya barista akan tercatat di sini.'
            }
            action={
              intent && (
                <button
                  type="button"
                  onClick={() => {
                    setIntent('');
                    setPage(1);
                  }}
                  className="btn-ghost min-h-11 px-5 text-sm"
                >
                  Tampilkan semua intent
                </button>
              )
            }
          />
        ) : (
          <div className="space-y-4">
            {logs.map((log) => (
              <article
                key={log.id}
                className="rounded-[var(--radius-card)] border border-line bg-crema p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3.5">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-facet/35 bg-facet/15 px-3 py-1 text-xs font-semibold text-facet">
                    {formatIntentLabel(log.intent)}
                  </span>
                  <span className="text-xs tabular-nums text-husk">
                    {formatTanggal(log.created_at)}
                  </span>
                </div>

                <div className="mt-4 grid gap-4 lg:grid-cols-[0.85fr_1.15fr] lg:gap-6">
                  <div>
                    <p className="text-xs font-medium text-husk">Pesan pelanggan</p>
                    <p className="mt-2 text-sm font-medium leading-6 text-foam">
                      {log.user_message}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-line bg-roast p-4">
                    <p className="text-xs font-medium text-husk">Jawaban asisten</p>
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-foam/85">
                      {log.bot_response}
                    </p>
                  </div>
                </div>
              </article>
            ))}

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
        )}
      </div>
    </AdminLayout>
  );
}
