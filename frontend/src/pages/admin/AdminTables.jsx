import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Copy, Printer, RotateCcw } from 'lucide-react';
import toast from 'react-hot-toast';
import AdminLayout from '../../features/admin/AdminLayout.jsx';
import AdminDialog from '../../features/admin/AdminDialog.jsx';
import TableQr from '../../features/admin/tables/TableQr.jsx';
import Sheet from '../../components/Sheet.jsx';
import ErrorMessage from '../../components/ErrorMessage.jsx';
import useMediaQuery from '../../lib/useMediaQuery.js';
import { getAdminTables, syncAdminTables, regenerateAdminTableCode } from '../../api/tables.js';
import { getAdminDeliverySettings } from '../../api/orders.js';
import { normalizeError } from '../../api/client.js';
import { buildTableUrl, isLocalUrl } from '../../lib/tableUrl.js';

const MAX_TABLES = 100;
const activeOnly = (items) => (items || []).filter((t) => t.is_active !== false);

function QrPreview({ table, onCopy, headingLevel = 'h2' }) {
  const url = buildTableUrl(table.code);
  const Heading = headingLevel;
  return (
    <div className="space-y-4">
      <div className="flex items-baseline justify-between gap-3">
        <Heading className="text-lg font-semibold text-foam">Meja {table.number}</Heading>
        <span className="text-sm tabular-nums text-husk">{table.code}</span>
      </div>
      <div className="mx-auto w-full max-w-60 rounded-md bg-white p-3">
        <TableQr value={url} label={`QR Meja ${table.number}`} className="aspect-square w-full" />
      </div>
      <p className="break-all text-center text-xs leading-5 text-husk">{url}</p>
      <div className="grid grid-cols-2 gap-2">
        <Link to={`/adminhimar/meja/cetak?meja=${table.number}`} className="adm-btn">
          <Printer className="h-4 w-4" aria-hidden="true" />
          Cetak
        </Link>
        <button type="button" onClick={() => onCopy(table)} className="adm-btn">
          <Copy className="h-4 w-4" aria-hidden="true" />
          Salin link
        </button>
      </div>
    </div>
  );
}

export default function AdminTables() {
  const [tables, setTables] = useState([]);
  const [dineInOpen, setDineInOpen] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [countInput, setCountInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [confirmTable, setConfirmTable] = useState(null);
  const [regenerating, setRegenerating] = useState(false);
  const mountedRef = useRef(true);
  const isDesktop = useMediaQuery('(min-width: 1024px)');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [items, settings] = await Promise.all([
        getAdminTables(),
        getAdminDeliverySettings().catch(() => null),
      ]);
      if (!mountedRef.current) return;
      const active = activeOnly(items);
      setTables(active);
      setCountInput(String(active.length));
      if (settings) setDineInOpen(settings.dine_in_enabled !== false);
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
      toast.error('Link tidak bisa disalin otomatis. Salin dari teks di bawah QR.');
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

  const selected = tables.find((t) => t.id === selectedId) || tables[0] || null;
  const showLocalWarning = tables.length > 0 && isLocalUrl(buildTableUrl('x'));

  const openTable = (table) => {
    setSelectedId(table.id);
    if (!isDesktop) setSheetOpen(true);
  };

  return (
    <AdminLayout
      title="Meja & QR"
      meta={
        !loading &&
        !error && (
          <>
            <span className="tabular-nums">{tables.length} meja aktif</span>
            {!dineInOpen && (
              <Link to="/adminhimar/pengaturan" className="font-semibold text-bara underline-offset-4 hover:underline">
                Pesan dari meja ditutup
              </Link>
            )}
          </>
        )
      }
      actions={
        !loading &&
        !error &&
        tables.length > 0 && (
          <Link to="/adminhimar/meja/cetak" className="adm-btn-primary">
            <Printer className="h-4 w-4" aria-hidden="true" />
            Cetak semua QR
          </Link>
        )
      }
    >
      {loading ? (
        <div className="space-y-px" aria-busy="true">
          <span className="sr-only">Memuat data meja dan QR...</span>
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="skeleton-night h-12 rounded-sm" />
          ))}
        </div>
      ) : error ? (
        <ErrorMessage tone="night" message={error} onRetry={load} />
      ) : (
        <div className="space-y-4">
          {showLocalWarning && (
            <p data-local-warning role="status" className="border-l-2 border-bara py-0.5 pl-3 text-sm text-bara">
              QR mengarah ke localhost, belum bisa dibuka dari HP pelanggan. Isi <code>VITE_PUBLIC_SITE_URL</code>.
            </p>
          )}

          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_18rem] xl:grid-cols-[minmax(0,1fr)_20rem]">
            <div className="min-w-0">
              {tables.length === 0 ? (
                <p className="border-y border-line py-10 text-center text-sm text-husk">
                  Belum ada meja. Isi jumlah meja di bawah lalu simpan.
                </p>
              ) : (
                <div className="adm-panel">
                <table className="adm-table">
                  <thead>
                    <tr>
                      <th scope="col">Meja</th>
                      <th scope="col">Kode</th>
                      <th scope="col" className="text-right">
                        <span className="sr-only">Aksi</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {tables.map((table) => {
                      const active = isDesktop && selected?.id === table.id;
                      return (
                        <tr key={table.id} data-table-row={table.number} className={active ? '[&>td]:bg-crema' : ''}>
                          <td className="relative">
                            {active && <span aria-hidden="true" className="absolute inset-y-0 left-0 w-0.5 bg-sand" />}
                            <button
                              type="button"
                              data-row-open
                              aria-current={active ? 'true' : undefined}
                              onClick={() => openTable(table)}
                              className="min-h-10 text-left font-semibold text-foam underline-offset-4 hover:underline"
                            >
                              Meja {table.number}
                            </button>
                          </td>
                          <td className="tabular-nums text-husk">{table.code}</td>
                          <td>
                            <div className="flex justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => handleCopy(table)}
                                className="adm-btn-ghost"
                                aria-label={`Salin link Meja ${table.number}`}
                              >
                                <Copy className="h-4 w-4" aria-hidden="true" />
                                <span className="hidden md:inline">Salin link</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmTable(table)}
                                className="adm-btn-ghost"
                                aria-label={`Buat ulang kode Meja ${table.number}`}
                              >
                                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                                <span className="hidden md:inline">Buat ulang kode</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                </div>
              )}

              <form onSubmit={handleSave} className="mt-5 flex flex-wrap items-end gap-3">
                <div>
                  <label htmlFor="table-count" className="adm-label mb-1.5">
                    Jumlah meja
                  </label>
                  <input
                    id="table-count"
                    type="number"
                    inputMode="numeric"
                    min="0"
                    max={MAX_TABLES}
                    step="1"
                    value={countInput}
                    onChange={(e) => setCountInput(e.target.value)}
                    className="adm-input w-24 tabular-nums"
                  />
                </div>
                <button type="submit" disabled={saving} className="adm-btn">
                  {saving ? 'Menyimpan...' : 'Simpan jumlah'}
                </button>
                <p className="basis-full text-xs text-husk">
                  Mengurangi jumlah menonaktifkan meja terakhir; menambah lagi memakai kode lama.
                </p>
              </form>
            </div>

            {isDesktop && selected && (
              <aside data-qr-preview aria-label="Pratinjau QR" className="adm-panel self-start p-5 lg:sticky lg:top-6">
                <QrPreview table={selected} onCopy={handleCopy} />
              </aside>
            )}
          </div>
        </div>
      )}

      {!isDesktop && (
        <Sheet
          open={sheetOpen && Boolean(selected)}
          onOpenChange={setSheetOpen}
          title={selected ? `Meja ${selected.number}` : 'Pratinjau QR'}
          hideTitle
          tone="admin"
        >
          {selected && (
            <div className="px-5 pb-6 pt-4">
              <QrPreview table={selected} onCopy={handleCopy} headingLevel="p" />
            </div>
          )}
        </Sheet>
      )}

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
            QR lama <strong className="text-foam">Meja {confirmTable.number}</strong> yang sudah tercetak langsung
            tidak berlaku. Cetak dan tempel QR baru setelah ini.
          </p>
        )}
      </AdminDialog>
    </AdminLayout>
  );
}
