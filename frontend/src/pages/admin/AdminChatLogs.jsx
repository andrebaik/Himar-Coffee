import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, RefreshCw, Trash2 } from 'lucide-react';
import client, { normalizeError } from '../../api/client.js';
import AdminLayout from '../../features/admin/AdminLayout.jsx';
import AdminDialog from '../../features/admin/AdminDialog.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import ErrorMessage from '../../components/ErrorMessage.jsx';
import { formatTanggal } from '../../lib/format.js';
import toast from 'react-hot-toast';

const INTENT_OPTIONS = [
  { value: '', label: 'Semua intent' },
  { value: 'sapaan', label: 'Sapaan' },
  { value: 'pamitan', label: 'Pamitan' },
  { value: 'tanya_menu', label: 'Tanya menu' },
  { value: 'tanya_menu_favorit', label: 'Tanya menu favorit' },
  { value: 'tanya_harga', label: 'Tanya harga' },
  { value: 'tanya_jam_buka', label: 'Tanya jam buka' },
  { value: 'tanya_lokasi', label: 'Tanya lokasi' },
  { value: 'tanya_pemesanan', label: 'Tanya pemesanan' },
  { value: 'tanya_event', label: 'Tanya event' },
  { value: 'tanya_promo', label: 'Tanya promo' },
  { value: 'keluhan', label: 'Keluhan' },
  { value: 'di_luar_konteks', label: 'Di luar konteks' },
];

const INTENT_MAP = Object.fromEntries(INTENT_OPTIONS.filter((opt) => opt.value).map((opt) => [opt.value, opt.label]));

const WAKTU = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Asia/Jakarta',
});
const formatWaktu = (iso) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '-' : WAKTU.format(d);
};

const formatIntentLabel = (raw) => {
  if (!raw) return 'Belum diklasifikasikan';
  if (INTENT_MAP[raw]) return INTENT_MAP[raw];
  const cleaned = String(raw).replace(/_/g, ' ').trim();
  return cleaned ? cleaned.charAt(0).toUpperCase() + cleaned.slice(1) : 'Belum diklasifikasikan';
};

// Jawaban dipotong 2 baris; tombol buka muncul hanya bila teksnya memang terpotong (diukur, bukan ditebak).
function BotAnswer({ id, text }) {
  const ref = useRef(null);
  const [open, setOpen] = useState(false);
  const [clamped, setClamped] = useState(false);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || open) return undefined;
    const measure = () => setClamped(el.scrollHeight > el.clientHeight + 1);
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, [text, open]);

  return (
    <>
      <p ref={ref} id={id} className={`mt-1 whitespace-pre-wrap leading-6 text-husk ${open ? '' : 'line-clamp-2'}`}>
        {text}
      </p>
      {(clamped || open) && (
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen((v) => !v)}
          className="mt-1 inline-flex min-h-8 items-center gap-1 text-xs font-semibold text-facet"
        >
          {open ? 'Ringkas' : 'Jawaban lengkap'}
          <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
        </button>
      )}
    </>
  );
}

export default function AdminChatLogs() {
  const [logs, setLogs] = useState([]);
  const [intent, setIntent] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  // { mode: 'one', log } | { mode: 'all' } | null
  const [deleting, setDeleting] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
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
  const intentLabel = intent ? formatIntentLabel(intent) : '';

  const handleDelete = async () => {
    if (!deleting) return;
    setIsDeleting(true);
    try {
      if (deleting.mode === 'one') {
        await client.delete(`/admin/chat-logs/${deleting.log.id}`);
      } else {
        await client.delete('/admin/chat-logs', {
          params: intent ? { intent } : {},
        });
      }
      toast.success('Riwayat chat dihapus');
      const lastOnPage = deleting.mode === 'one' && logs.length === 1 && page > 1;
      const resetPage = deleting.mode === 'all' && page !== 1;
      setDeleting(null);
      if (lastOnPage) setPage((p) => p - 1);
      else if (resetPage) setPage(1);
      else fetchLogs();
    } catch (err) {
      toast.error(normalizeError(err).message || 'Gagal menghapus riwayat chat');
    } finally {
      setIsDeleting(false);
    }
  };

  const refreshButton = (
    <button
      type="button"
      onClick={fetchLogs}
      disabled={loading}
      className="adm-icon-btn"
      aria-label="Segarkan riwayat chat"
      title="Segarkan"
    >
      <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
    </button>
  );

  return (
    <AdminLayout
      title="Riwayat chat"
      meta={!loading && !error && <span className="tabular-nums">{total} percakapan</span>}
      mobileAction={refreshButton}
      actions={<div className="hidden lg:block">{refreshButton}</div>}
    >
      <div className="space-y-3">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1 sm:max-w-64">
            <label htmlFor="chat-intent" className="sr-only">
              Filter intent
            </label>
            <select
              id="chat-intent"
              value={intent}
              onChange={(e) => {
                setIntent(e.target.value);
                setPage(1);
              }}
              className="adm-select"
            >
              {INTENT_OPTIONS.map((opt) => (
                <option key={opt.value || 'all'} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          {!loading && !error && logs.length > 0 && (
            <button type="button" onClick={() => setDeleting({ mode: 'all' })} className="adm-btn ml-auto shrink-0">
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              {intent ? 'Hapus yang tampil' : 'Hapus semua'}
            </button>
          )}
        </div>

        {error && !loading ? (
          <ErrorMessage tone="night" message={error} onRetry={fetchLogs} />
        ) : loading ? (
          <div className="space-y-px" aria-busy="true">
            <span className="sr-only">Memuat riwayat percakapan...</span>
            {[1, 2, 3, 4].map((idx) => (
              <div key={idx} className="skeleton-night h-14 rounded-sm" />
            ))}
          </div>
        ) : logs.length === 0 ? (
          <div className="border-y border-line py-14 text-center">
            <p className="font-semibold text-foam">Belum ada percakapan</p>
            <p className="mt-1 text-sm text-husk">
              {intent
                ? `Belum ada percakapan dengan intent ${formatIntentLabel(intent).toLowerCase()}.`
                : 'Pertanyaan pelanggan lewat Tanya barista tercatat di sini.'}
            </p>
            {intent && (
              <button
                type="button"
                onClick={() => {
                  setIntent('');
                  setPage(1);
                }}
                className="adm-btn mt-4"
              >
                Tampilkan semua intent
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="adm-panel">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th scope="col" className="hidden w-32 md:table-cell">
                      Waktu
                    </th>
                    <th scope="col" className="hidden w-44 sm:table-cell">
                      Intent
                    </th>
                    <th scope="col">Percakapan</th>
                    <th scope="col" className="w-12">
                      <span className="sr-only">Aksi</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => {
                    return (
                      <tr key={log.id} className="align-top">
                        <td className="hidden whitespace-nowrap tabular-nums text-husk md:table-cell">
                          {formatWaktu(log.created_at)}
                        </td>
                        <td className="hidden sm:table-cell">
                          <span
                            className={`adm-badge ${log.intent === 'keluhan' ? 'adm-badge-warn' : 'adm-badge-muted'}`}
                          >
                            {formatIntentLabel(log.intent)}
                          </span>
                        </td>
                        <td className="w-full max-w-0">
                          <p className="mb-1 text-xs text-husk sm:hidden">
                            {formatIntentLabel(log.intent)} · {formatWaktu(log.created_at)}
                          </p>
                          <p className="text-[0.9375rem] font-semibold leading-snug text-foam">{log.user_message}</p>
                          <BotAnswer id={`chat-answer-${log.id}`} text={log.bot_response} />
                        </td>
                        <td className="!pl-0 text-right">
                          <button
                            type="button"
                            onClick={() => setDeleting({ mode: 'one', log })}
                            className="adm-icon-btn -my-1"
                            aria-label={`Hapus percakapan: ${log.user_message}`}
                            title="Hapus"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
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
        )}
      </div>

      <AdminDialog
        open={Boolean(deleting)}
        onClose={() => !isDeleting && setDeleting(null)}
        title={
          deleting?.mode === 'one'
            ? 'Hapus percakapan ini?'
            : intent
              ? `Hapus ${total} percakapan dengan intent ${intentLabel}?`
              : `Hapus semua ${total} percakapan?`
        }
        confirmLabel={isDeleting ? 'Menghapus...' : 'Ya, hapus'}
        busy={isDeleting}
        onConfirm={handleDelete}
      >
        {deleting?.mode === 'one' ? (
          <p>
            Pertanyaan <strong className="text-foam">{deleting.log.user_message}</strong> beserta jawabannya akan
            dihapus. Tindakan ini tidak dapat dibatalkan.
          </p>
        ) : (
          <p>
            {intent ? `Semua percakapan dengan intent ${intentLabel}` : 'Seluruh riwayat chat'} akan dihapus dari
            database. Tindakan ini tidak dapat dibatalkan.
          </p>
        )}
      </AdminDialog>
    </AdminLayout>
  );
}
