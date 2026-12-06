import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Filter,
  Loader2,
  MessageSquare,
} from 'lucide-react';
import client, { normalizeError } from '../../api/client.js';
import AdminLayout from '../../features/admin/AdminLayout.jsx';
import { formatTanggal } from '../../lib/format.js';
import toast from 'react-hot-toast';

const intentLabels = {
  tanya_menu: 'Tanya menu',
  tanya_event: 'Tanya event',
  pemesanan: 'Pemesanan',
  keluhan: 'Keluhan',
  di_luar_konteks: 'Di luar konteks',
};

const intentTones = {
  tanya_menu: 'bg-sage/12 text-sage-dark',
  tanya_event: 'bg-gold/20 text-[#8a6414]',
  pemesanan: 'bg-terracotta/12 text-terracotta-dark',
  keluhan: 'bg-terracotta/15 text-terracotta-dark',
  di_luar_konteks: 'bg-cream-deep text-espresso-soft',
};

export default function AdminChatLogs() {
  const [logs, setLogs] = useState([]);
  const [intent, setIntent] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const limit = 20;

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const params = { page, limit };
      if (intent) params.intent = intent;
      const res = await client.get('/admin/chat-logs', { params });
      const data = res.data.data;
      setLogs(data.items || []);
      setTotal(data.total || 0);
    } catch (err) {
      toast.error(normalizeError(err).message || 'Gagal memuat log chat');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [page, intent]);

  const totalPages = Math.ceil(total / limit) || 1;

  return (
    <AdminLayout title="Riwayat chat">
      <div className="space-y-6">
        <section className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="max-w-2xl text-sm leading-7 text-muted">
              Baca pertanyaan pelanggan untuk menemukan menu atau informasi yang perlu dibuat
              lebih jelas.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-medium text-espresso-soft">
                <MessageSquare className="h-3.5 w-3.5 text-terracotta" aria-hidden="true" />
                {total} interaksi tercatat
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Filter className="h-4 w-4 shrink-0 text-terracotta" aria-hidden="true" />
            <label htmlFor="intent-filter" className="shrink-0 text-xs font-semibold text-espresso">
              Filter intent
            </label>
            <select
              id="intent-filter"
              value={intent}
              onChange={(event) => {
                setIntent(event.target.value);
                setPage(1);
              }}
              className="input min-h-11 w-auto min-w-[10.5rem] py-0 text-xs"
            >
              <option value="">Semua intent</option>
              {Object.entries(intentLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </section>

        <div className="card overflow-hidden">
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead className="border-b border-line bg-cream-deep/50 text-[0.63rem] font-semibold uppercase tracking-[0.12em] text-muted">
                <tr>
                  <th scope="col" className="px-5 py-4">Waktu</th>
                  <th scope="col" className="px-5 py-4">Intent</th>
                  <th scope="col" className="px-5 py-4">Pesan pelanggan</th>
                  <th scope="col" className="px-5 py-4">Jawaban asisten</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/70">
                {loading ? (
                  <tr>
                    <td colSpan="4" className="px-5 py-16 text-center">
                      <span className="inline-flex flex-col items-center gap-3 text-sm text-muted">
                        <Loader2 className="h-6 w-6 animate-spin text-terracotta" aria-hidden="true" />
                        Memuat riwayat chat…
                      </span>
                    </td>
                  </tr>
                ) : logs.length === 0 ? (
                  <tr>
                    <td colSpan="4" className="px-5 py-16 text-center">
                      <span className="inline-flex flex-col items-center gap-3 text-sm text-muted">
                        <MessageSquare className="h-6 w-6 text-terracotta" aria-hidden="true" />
                        Belum ada riwayat chat untuk filter ini.
                      </span>
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => (
                    <tr key={log.id} className="align-top transition hover:bg-cream/60">
                      <td className="whitespace-nowrap px-5 py-5 text-xs text-muted">
                        {formatTanggal(log.created_at)}
                      </td>
                      <td className="px-5 py-5">
                        <span
                          className={`badge ${
                            intentTones[log.intent] || 'bg-cream-deep text-espresso-soft'
                          }`}
                        >
                          {intentLabels[log.intent] || log.intent || 'Belum diklasifikasikan'}
                        </span>
                      </td>
                      <td className="max-w-sm px-5 py-5 font-medium leading-6 text-espresso">
                        {log.user_message}
                      </td>
                      <td className="max-w-lg whitespace-pre-wrap px-5 py-5 leading-6 text-muted">
                        {log.bot_response}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="divide-y divide-line/70 md:hidden">
            {loading ? (
              <div className="flex flex-col items-center gap-3 px-5 py-16 text-center text-sm text-muted">
                <Loader2 className="h-6 w-6 animate-spin text-terracotta" aria-hidden="true" />
                Memuat riwayat chat…
              </div>
            ) : logs.length === 0 ? (
              <div className="flex flex-col items-center gap-3 px-5 py-16 text-center text-sm text-muted">
                <MessageSquare className="h-6 w-6 text-terracotta" aria-hidden="true" />
                Belum ada riwayat chat untuk filter ini.
              </div>
            ) : (
              logs.map((log) => (
                <article key={log.id} className="p-5">
                  <div className="flex items-center justify-between gap-3">
                    <span
                      className={`badge ${
                        intentTones[log.intent] || 'bg-cream-deep text-espresso-soft'
                      }`}
                    >
                      {intentLabels[log.intent] || log.intent || 'Belum diklasifikasikan'}
                    </span>
                    <span className="text-right text-[0.68rem] text-muted">
                      {formatTanggal(log.created_at)}
                    </span>
                  </div>
                  <div className="mt-4 grid gap-4">
                    <div className="rounded-2xl bg-cream/60 p-3.5">
                      <p className="text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-muted">
                        Pesan pelanggan
                      </p>
                      <p className="mt-1.5 text-sm leading-6 text-espresso">{log.user_message}</p>
                    </div>
                    <div className="rounded-2xl border border-line bg-surface p-3.5">
                      <p className="text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-muted">
                        Jawaban asisten
                      </p>
                      <p className="mt-1.5 whitespace-pre-wrap text-sm leading-6 text-espresso-soft">
                        {log.bot_response}
                      </p>
                    </div>
                  </div>
                </article>
              ))
            )}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-line bg-cream/60 px-5 py-4">
              <span className="text-xs text-muted">
                Halaman {page} dari {totalPages}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setPage((value) => Math.max(1, value - 1))}
                  disabled={page <= 1}
                  className="icon-btn disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label="Halaman sebelumnya"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
                  disabled={page >= totalPages}
                  className="icon-btn disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label="Halaman berikutnya"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
