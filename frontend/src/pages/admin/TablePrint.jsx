import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Printer } from 'lucide-react';
import HimarEmblem from '../../components/fx/HimarEmblem.jsx';
import HimarWordmark from '../../components/fx/HimarWordmark.jsx';
import TableQr from '../../features/admin/tables/TableQr.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import ErrorMessage from '../../components/ErrorMessage.jsx';
import { getAdminTables } from '../../api/tables.js';
import { normalizeError } from '../../api/client.js';
import { buildTableUrl } from '../../lib/tableUrl.js';

const PER_SHEET = 4;

export default function TablePrint() {
  const [params] = useSearchParams();
  const only = params.get('meja');
  const [tables, setTables] = useState(null);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    document.title = 'Cetak QR meja | Himar';
    setError(null);
    getAdminTables()
      .then((items) => {
        if (!cancelled) setTables(items.filter((t) => t.is_active !== false));
      })
      .catch((err) => {
        if (!cancelled) setError(normalizeError(err).message || 'Gagal memuat data meja');
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const visible = tables
    ? only
      ? tables.filter((t) => String(t.number) === String(only))
      : tables
    : [];
  const sheets = [];
  for (let i = 0; i < visible.length; i += PER_SHEET) sheets.push(visible.slice(i, i + PER_SHEET));

  return (
    <div className="table-print min-h-screen bg-roast text-foam print:bg-white print:text-black">
      <style>{`
        @page { size: A4; margin: 10mm; }
        @media print {
          html, body { background: #fff !important; }
          .table-print { background: #fff !important; color: #000 !important; }
          .print-hide { display: none !important; }
          .print-sheet { margin: 0 !important; box-shadow: none !important; border-radius: 0 !important; break-after: page; page-break-after: always; }
          .print-sheet:last-child { break-after: auto; page-break-after: auto; }
        }
      `}</style>

      <h1 className="sr-only">Pratinjau cetak QR meja Himar Coffee</h1>

      <header className="print-hide sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-line bg-roast-deep/95 px-4 py-3 backdrop-blur-sm sm:px-6">
        <Link to="/adminhimar/meja" className="btn-ghost min-h-11 px-4 text-sm">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Kembali
        </Link>

        {tables && visible.length > 0 && (
          <p className="hidden text-sm tabular-nums text-husk sm:block">
            Pratinjau A4: {visible.length} kartu, {sheets.length} lembar
          </p>
        )}

        <button
          type="button"
          onClick={() => window.print()}
          disabled={visible.length === 0}
          className="btn-sand min-h-11 px-5 text-sm disabled:opacity-45"
        >
          <Printer className="h-4 w-4" aria-hidden="true" />
          Cetak
        </button>
      </header>

      <main className="print:p-0">
        {error ? (
          <div className="print-hide mx-auto max-w-lg px-4 py-10">
            <ErrorMessage
              tone="night"
              message={error}
              onRetry={() => setAttempt((n) => n + 1)}
            />
          </div>
        ) : !tables ? (
          <div className="print-hide mx-auto max-w-md px-4 py-16 text-center" aria-busy="true">
            <p className="text-sm text-husk">Memuat kartu QR meja...</p>
          </div>
        ) : visible.length === 0 ? (
          <div className="print-hide mx-auto max-w-lg px-4 py-12">
            <EmptyState
              title={only ? `Meja ${only} tidak ditemukan` : 'Belum ada meja untuk dicetak'}
              description="Kembali ke halaman Meja & QR untuk mengatur jumlah meja terlebih dahulu."
              action={
                <Link to="/adminhimar/meja" className="btn-sand min-h-11 px-5 text-sm">
                  Atur meja
                </Link>
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto px-4 py-8 print:overflow-visible print:p-0">
            {sheets.map((sheet, si) => (
              <section
                key={si}
                data-sheet
                className="print-sheet mx-auto mb-8 grid rounded-xl bg-white text-black shadow-[0_32px_80px_-16px_rgba(24,15,10,0.95)] print:mb-0"
                style={{
                  width: '190mm',
                  height: '277mm',
                  boxSizing: 'border-box',
                  gridTemplateColumns: '1fr 1fr',
                  gridTemplateRows: '1fr 1fr',
                }}
              >
                {sheet.map((table) => {
                  const url = buildTableUrl(table.code);
                  return (
                    <article
                      key={table.id}
                      data-card
                      className="flex min-h-0 flex-col items-center justify-center text-center"
                      style={{ border: '1px dashed #000', padding: '6mm', boxSizing: 'border-box' }}
                    >
                      <div className="flex items-center gap-2">
                        <HimarEmblem title="" className="h-8 w-auto text-black" />
                        <HimarWordmark title="Himar" className="h-4 w-auto text-black" />
                      </div>
                      <h2 className="mt-1 text-4xl font-bold leading-none text-black">
                        Meja {table.number}
                      </h2>
                      <TableQr
                        value={url}
                        label={`QR Meja ${table.number}`}
                        className="mt-2"
                        size="55mm"
                        margin={4}
                      />
                      <p className="mt-1 text-sm font-bold text-black">Scan untuk pesan dari meja</p>
                      <p className="text-[11px] leading-4 text-black">
                        Bayar dari HP: QRIS, e-wallet, atau kartu.
                      </p>
                      <p className="text-[11px] leading-4 text-black">
                        Mau bayar tunai? Pesan langsung di kasir.
                      </p>
                      <p className="mt-1 break-all text-[8px] leading-3 text-black">{url}</p>
                    </article>
                  );
                })}
              </section>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
