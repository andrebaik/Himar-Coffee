import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Copy, Printer, QrCode, RefreshCw, RotateCcw, Save, X } from 'lucide-react';
import toast from 'react-hot-toast';
import AdminLayout from '../../features/admin/AdminLayout.jsx';
import TableQr from '../../features/admin/tables/TableQr.jsx';
import { getAdminTables, syncAdminTables, regenerateAdminTableCode } from '../../api/tables.js';
import { getAdminDeliverySettings, updateAdminDeliverySettings } from '../../api/orders.js';
import { normalizeError } from '../../api/client.js';
import { buildTableUrl, isLocalUrl } from '../../lib/tableUrl.js';

const MAX_TABLES = 100;
const activeOnly = (items) => (items || []).filter((t) => t.is_active !== false);

export default function AdminTables() {
  const [tables, setTables] = useState([]);
  const [enabled, setEnabled] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [countInput, setCountInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [confirmTable, setConfirmTable] = useState(null);
  const [regenerating, setRegenerating] = useState(false);
  const mountedRef = useRef(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [items, settings] = await Promise.all([getAdminTables(), getAdminDeliverySettings()]);
      if (!mountedRef.current) return;
      const active = activeOnly(items);
      setTables(active);
      setCountInput(String(active.length));
      setEnabled(settings.dine_in_enabled !== false);
    } catch (err) {
      if (mountedRef.current) setError(normalizeError(err).message || 'Gagal memuat data meja');
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    document.title = 'Meja & QR | Himar';
    load();
    return () => {
      mountedRef.current = false;
    };
  }, [load]);

  useEffect(() => {
    if (!confirmTable) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape' && !regenerating) setConfirmTable(null);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [confirmTable, regenerating]);

  const handleToggle = async () => {
    if (toggling) return;
    const next = !enabled;
    setToggling(true);
    try {
      const updated = await updateAdminDeliverySettings({ dine_in_enabled: next });
      if (!mountedRef.current) return;
      setEnabled(updated?.dine_in_enabled !== undefined ? updated.dine_in_enabled !== false : next);
      toast.success(next ? 'Pesan dari meja dibuka' : 'Pesan dari meja ditutup');
    } catch (err) {
      toast.error(normalizeError(err).message || 'Gagal mengubah sakelar pesan dari meja');
    } finally {
      if (mountedRef.current) setToggling(false);
    }
  };

  const handleSave = async (event) => {
    event.preventDefault();
    if (saving) return;
    const count = Number(countInput);
    if (countInput.trim() === '' || !Number.isInteger(count) || count < 0 || count > MAX_TABLES) {
      toast.error(`Jumlah meja harus angka bulat 0 sampai ${MAX_TABLES}`);
      return;
    }
    setSaving(true);
    try {
      const items = await syncAdminTables(count);
      if (!mountedRef.current) return;
      const active = activeOnly(items);
      setTables(active);
      setCountInput(String(active.length));
      toast.success('Jumlah meja disimpan');
    } catch (err) {
      toast.error(normalizeError(err).message || 'Gagal menyimpan jumlah meja');
    } finally {
      if (mountedRef.current) setSaving(false);
    }
  };

  const handleCopy = async (table) => {
    try {
      await navigator.clipboard.writeText(buildTableUrl(table.code));
      toast.success(`Link Meja ${table.number} disalin`);
    } catch {
      toast.error('Link tidak bisa disalin otomatis. Salin dari teks di kartu.');
    }
  };

  const handleRegenerate = async () => {
    if (!confirmTable || regenerating) return;
    setRegenerating(true);
    try {
      const updated = await regenerateAdminTableCode(confirmTable.id);
      if (!mountedRef.current) return;
      setTables((prev) => prev.map((t) => (t.id === updated.id ? { ...t, ...updated } : t)));
      toast.success(`Kode Meja ${confirmTable.number} diganti. Cetak QR baru.`);
      setConfirmTable(null);
    } catch (err) {
      toast.error(normalizeError(err).message || 'Gagal membuat kode baru');
    } finally {
      if (mountedRef.current) setRegenerating(false);
    }
  };

  const showLocalWarning = tables.length > 0 && isLocalUrl(buildTableUrl('x'));

  return (
    <AdminLayout title="Meja & QR">
      <div className="space-y-6">
        {loading ? (
          <div className="space-y-4" aria-busy="true">
            <div className="h-24 animate-pulse border border-line-strong bg-crema-high/70" />
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-72 animate-pulse border border-line-strong bg-crema-high/70" />
              ))}
            </div>
          </div>
        ) : error ? (
          <div role="alert" className="border border-sand bg-crema-high p-5 text-sm text-sand">
            <p className="font-semibold">{error}</p>
            <button
              type="button"
              onClick={load}
              className="mt-3 inline-flex min-h-11 items-center gap-2 bg-sand px-4 text-xs font-bold text-roast"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Coba lagi
            </button>
          </div>
        ) : (
          <>
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="flex items-start justify-between gap-4 border border-line-strong bg-crema p-5">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <QrCode className="h-4 w-4 text-sand" aria-hidden="true" />
                    <p className="text-sm font-bold text-foam">Pesan dari meja</p>
                    <span
                      className={`border px-2 py-0.5 text-[0.6rem] font-bold ${enabled ? 'border-facet/60 bg-crema-high text-facet' : 'border-sand/50 bg-crema-high text-sand'}`}
                    >
                      {enabled ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </div>
                  <p className="text-xs leading-5 text-husk">
                    Matikan saat kedai tutup. QR tetap bisa dipindai, tetapi pelanggan tidak bisa memesan.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  aria-label="Pesan dari meja"
                  disabled={toggling}
                  onClick={handleToggle}
                  className={`relative inline-flex h-7 w-13 shrink-0 items-center rounded-full border transition-colors duration-200 disabled:opacity-50 ${enabled ? 'border-sand bg-sand' : 'border-line-strong bg-crema-high'}`}
                >
                  <span
                    className={`inline-block h-5 w-5 rounded-full bg-roast transition-transform duration-200 ${enabled ? 'translate-x-7' : 'translate-x-1'}`}
                  />
                </button>
              </div>

              <form onSubmit={handleSave} className="border border-line-strong bg-crema p-5">
                <label htmlFor="table-count" className="text-sm font-bold text-foam">
                  Jumlah meja
                </label>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <input
                    id="table-count"
                    type="number"
                    inputMode="numeric"
                    min="0"
                    max={MAX_TABLES}
                    step="1"
                    value={countInput}
                    onChange={(e) => setCountInput(e.target.value)}
                    className="min-h-11 w-28 border border-line-strong bg-roast px-3 text-sm tabular-nums text-foam"
                  />
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex min-h-11 items-center gap-2 bg-sand px-5 text-xs font-bold text-roast transition hover:opacity-90 disabled:opacity-50"
                  >
                    <Save className="h-4 w-4" aria-hidden="true" />
                    {saving ? 'Menyimpan...' : 'Simpan'}
                  </button>
                </div>
                <p className="mt-2 text-xs leading-5 text-husk">
                  0 sampai {MAX_TABLES}. Mengurangi jumlah menonaktifkan meja terakhir; menambah lagi memakai kode lama.
                </p>
              </form>
            </div>

            {showLocalWarning && (
              <div
                role="status"
                className="flex items-start gap-3 border border-sand/60 bg-crema-high p-4 text-xs leading-5 text-sand"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  QR ini mengarah ke localhost dan tidak bisa dibuka dari HP pelanggan. Cetak QR dari web yang sudah
                  online, atau isi VITE_PUBLIC_SITE_URL.
                </span>
              </div>
            )}

            {tables.length === 0 ? (
              <div className="border border-line-strong bg-crema px-6 py-16 text-center">
                <QrCode className="mx-auto h-10 w-10 text-sand/70" aria-hidden="true" />
                <p className="mx-auto mt-4 max-w-md text-sm leading-6 text-husk">
                  Belum ada meja. Isi Jumlah meja lalu klik Simpan untuk membuat QR tiap meja.
                </p>
              </div>
            ) : (
              <>
                <div className="flex justify-end">
                  <Link
                    to="/adminhimar/meja/cetak"
                    className="inline-flex min-h-11 items-center gap-2 border border-sand bg-crema px-4 text-xs font-bold text-foam transition hover:bg-roast-deep hover:text-sand"
                  >
                    <Printer className="h-4 w-4" aria-hidden="true" />
                    Cetak semua QR
                  </Link>
                </div>
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {tables.map((table) => {
                    const url = buildTableUrl(table.code);
                    return (
                      <article key={table.id} className="min-w-0 border border-line-strong bg-crema p-5">
                        <h2 className="font-semibold [font-stretch:110%] text-2xl leading-none text-foam">
                          Meja {table.number}
                        </h2>
                        <div className="mx-auto mt-4 w-44 bg-white p-1">
                          <TableQr value={url} label={`QR Meja ${table.number}`} className="aspect-square w-full" />
                        </div>
                        <p className="mt-3 break-all text-center text-[0.7rem] leading-4 text-husk">{url}</p>
                        <div className="mt-4 grid grid-cols-2 gap-2">
                          <Link
                            to={`/adminhimar/meja/cetak?meja=${table.number}`}
                            className="inline-flex min-h-11 items-center justify-center gap-2 border border-sand px-3 text-xs font-bold text-foam transition hover:bg-roast-deep hover:text-sand"
                          >
                            <Printer className="h-4 w-4" aria-hidden="true" />
                            Cetak
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleCopy(table)}
                            className="inline-flex min-h-11 items-center justify-center gap-2 border border-line-strong px-3 text-xs font-bold text-foam transition hover:border-sand"
                          >
                            <Copy className="h-4 w-4" aria-hidden="true" />
                            Salin link
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmTable(table)}
                            className="col-span-2 inline-flex min-h-11 items-center justify-center gap-2 border border-line-strong px-3 text-xs font-bold text-husk transition hover:border-sand hover:text-foam"
                          >
                            <RotateCcw className="h-4 w-4" aria-hidden="true" />
                            Buat ulang kode
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </>
            )}
          </>
        )}
      </div>

      {confirmTable && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-roast-deep/65 p-0 md:items-center md:p-6"
          role="presentation"
        >
          <div className="fixed inset-0" onClick={() => !regenerating && setConfirmTable(null)} />
          <div
            className="relative z-10 w-full max-w-md border border-line-strong bg-crema shadow-[0_24px_60px_-20px_rgba(0,0,0,0.6)]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="regen-title"
          >
            <div className="flex items-center justify-between border-b border-line-strong bg-crema-high p-5">
              <h2 id="regen-title" className="text-2xl leading-none text-foam">
                Buat ulang kode Meja {confirmTable.number}
              </h2>
              <button
                type="button"
                onClick={() => setConfirmTable(null)}
                disabled={regenerating}
                className="inline-flex min-h-11 min-w-11 items-center justify-center text-husk transition hover:bg-crema hover:text-foam"
                aria-label="Tutup"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <p className="p-5 text-sm leading-6 text-foam">
              QR lama Meja {confirmTable.number} yang sudah tercetak langsung tidak berlaku. Cetak dan tempel QR baru
              setelah ini.
            </p>
            <div className="flex flex-col-reverse gap-2 border-t border-line-strong p-5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setConfirmTable(null)}
                disabled={regenerating}
                className="min-h-11 border border-line-strong px-5 text-xs font-bold text-foam transition hover:border-sand disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleRegenerate}
                disabled={regenerating}
                className="min-h-11 bg-sand px-5 text-xs font-bold text-roast transition hover:opacity-90 disabled:opacity-50"
              >
                {regenerating ? 'Membuat...' : 'Buat kode baru'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
