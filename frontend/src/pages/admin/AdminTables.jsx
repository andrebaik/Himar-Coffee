import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Copy, Printer, QrCode, RotateCcw, Save } from 'lucide-react';
import toast from 'react-hot-toast';
import AdminLayout from '../../features/admin/AdminLayout.jsx';
import AdminDialog from '../../features/admin/AdminDialog.jsx';
import TableQr from '../../features/admin/tables/TableQr.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import ErrorMessage from '../../components/ErrorMessage.jsx';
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
    <AdminLayout
      title="Meja & QR"
      description="Atur jumlah meja aktif dan cetak kartu QR untuk pemesanan langsung dari meja."
      meta={
        !loading &&
        !error && (
          <>
            <span className="tabular-nums">{tables.length} meja aktif</span>
            <span
              className={`inline-flex items-center gap-1.5 font-semibold ${
                enabled ? 'text-facet' : 'text-sand'
              }`}
            >
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 rotate-45 ${enabled ? 'bg-facet' : 'bg-sand'}`}
              />
              {enabled ? 'Pesan dari meja terbuka' : 'Pesan dari meja ditutup'}
            </span>
          </>
        )
      }
      actions={
        !loading &&
        !error &&
        tables.length > 0 && (
          <Link to="/adminhimar/meja/cetak" className="btn-sand min-h-11 px-5 text-sm">
            <Printer className="h-4 w-4" aria-hidden="true" />
            Cetak semua QR
          </Link>
        )
      }
    >
      <div className="space-y-6">
        {loading ? (
          <div className="space-y-5" aria-busy="true">
            <span className="sr-only">Memuat data meja dan QR...</span>
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="skeleton-night h-32 rounded-[var(--radius-card)]" />
              <div className="skeleton-night h-32 rounded-[var(--radius-card)]" />
            </div>
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="skeleton-night h-80 rounded-[var(--radius-card)]" />
              ))}
            </div>
          </div>
        ) : error ? (
          <ErrorMessage tone="night" message={error} onRetry={load} />
        ) : (
          <>
            <div className="grid gap-4 lg:grid-cols-2">
              <section
                aria-label="Status pesan dari meja"
                className="flex items-start justify-between gap-4 rounded-[var(--radius-card)] border border-line bg-crema p-5 sm:p-6"
              >
                <div className="min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <QrCode className="h-4 w-4 shrink-0 text-sand" aria-hidden="true" />
                    <h2 className="text-base font-semibold text-foam">Pesan dari meja</h2>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                        enabled
                          ? 'border-facet/35 bg-facet/15 text-facet'
                          : 'border-sand/35 bg-sand/15 text-sand'
                      }`}
                    >
                      {enabled ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </div>
                  <p className="text-sm leading-6 text-husk">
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
                  className="inline-flex min-h-11 shrink-0 items-center px-1 disabled:opacity-45"
                >
                  <span
                    className={`relative inline-flex h-7 w-13 items-center rounded-full border transition-colors duration-200 ${
                      enabled ? 'border-sand bg-sand' : 'border-line-strong bg-crema-high'
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 rounded-full bg-roast transition-transform duration-200 ${
                        enabled ? 'translate-x-7' : 'translate-x-1'
                      }`}
                    />
                  </span>
                </button>
              </section>

              <form
                onSubmit={handleSave}
                className="rounded-[var(--radius-card)] border border-line bg-crema p-5 sm:p-6"
              >
                <label htmlFor="table-count" className="block text-base font-semibold text-foam">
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
                    className="min-h-12 w-28 rounded-2xl border border-line-strong bg-roast px-4 text-base tabular-nums text-foam transition-colors focus:border-sand sm:text-sm"
                  />
                  <button
                    type="submit"
                    disabled={saving}
                    className="btn-sand min-h-12 px-6 text-sm disabled:opacity-45"
                  >
                    <Save className="h-4 w-4" aria-hidden="true" />
                    {saving ? 'Menyimpan...' : 'Simpan'}
                  </button>
                </div>
                <p className="mt-2.5 text-xs leading-5 text-husk">
                  0 sampai {MAX_TABLES}. Mengurangi jumlah menonaktifkan meja terakhir; menambah lagi memakai kode lama.
                </p>
              </form>
            </div>

            {showLocalWarning && (
              <div
                role="status"
                className="flex items-start gap-3 rounded-2xl border border-sand/45 bg-crema p-4 text-xs leading-5 text-sand"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  QR ini mengarah ke localhost dan tidak bisa dibuka dari HP pelanggan. Cetak QR dari web yang sudah
                  online, atau isi <code>VITE_PUBLIC_SITE_URL</code>.
                </span>
              </div>
            )}

            {tables.length === 0 ? (
              <EmptyState
                title="Belum ada meja"
                description="Isi jumlah meja di atas lalu klik Simpan untuk membuat QR tiap meja."
              />
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {tables.map((table) => {
                  const url = buildTableUrl(table.code);
                  return (
                    <article
                      key={table.id}
                      className="min-w-0 rounded-[var(--radius-card)] border border-line bg-crema p-5 sm:p-6"
                    >
                      <div className="flex items-baseline justify-between gap-3">
                        <h2 className="headline text-2xl">Meja {table.number}</h2>
                        <span className="text-xs tabular-nums text-husk">Kode {table.code}</span>
                      </div>

                      <div className="mx-auto mt-5 w-44 rounded-2xl bg-white p-3">
                        <TableQr
                          value={url}
                          label={`QR Meja ${table.number}`}
                          className="aspect-square w-full"
                        />
                      </div>

                      <p className="mt-3.5 break-all text-center text-xs leading-5 text-husk">
                        {url}
                      </p>

                      <div className="mt-5 grid grid-cols-2 gap-2.5">
                        <Link
                          to={`/adminhimar/meja/cetak?meja=${table.number}`}
                          className="btn-sand min-h-11 px-3 text-xs"
                        >
                          <Printer className="h-4 w-4" aria-hidden="true" />
                          Cetak
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleCopy(table)}
                          className="btn-ghost min-h-11 px-3 text-xs"
                        >
                          <Copy className="h-4 w-4" aria-hidden="true" />
                          Salin link
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => setConfirmTable(table)}
                        className="mt-2.5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-line px-4 text-xs font-medium text-husk transition hover:border-line-strong hover:text-foam"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        Buat ulang kode
                      </button>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>

      <AdminDialog
        open={Boolean(confirmTable)}
        onClose={() => setConfirmTable(null)}
        title={confirmTable ? `Buat ulang kode Meja ${confirmTable.number}?` : ''}
        icon={RotateCcw}
        confirmLabel={regenerating ? 'Membuat...' : 'Buat kode baru'}
        busy={regenerating}
        onConfirm={handleRegenerate}
      >
        {confirmTable && (
          <p>
            QR lama <strong className="text-foam">Meja {confirmTable.number}</strong> yang sudah
            tercetak langsung tidak berlaku. Cetak dan tempel QR baru setelah ini.
          </p>
        )}
      </AdminDialog>
    </AdminLayout>
  );
}
