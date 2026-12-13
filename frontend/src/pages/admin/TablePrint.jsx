import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Printer, RefreshCw } from 'lucide-react';
import HimarEmblem from '../../components/fx/HimarEmblem.jsx';
import HimarWordmark from '../../components/fx/HimarWordmark.jsx';
import TableQr from '../../features/admin/tables/TableQr.jsx';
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
    <div className="table-print min-h-screen bg-neutral-200 text-black print:bg-white">
      <style>{`
        @page { size: A4; margin: 10mm; }
        @media print {
          html, body { background: #fff !important; }
          .table-print { background: #fff !important; }
          .print-hide { display: none !important; }
          .print-sheet { margin: 0 !important; box-shadow: none !important; break-after: page; page-break-after: always; }
          .print-sheet:last-child { break-after: auto; page-break-after: auto; }
        }
      `}</style>

      <div className="print-hide sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-neutral-400 bg-white px-4 py-3">
        <Link
          to="/adminhimar/meja"
          className="inline-flex min-h-11 items-center gap-2 border border-black px-4 text-sm font-bold text-black"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Kembali
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          disabled={visible.length === 0}
          className="inline-flex min-h-11 items-center gap-2 bg-black px-5 text-sm font-bold text-white disabled:opacity-40"
        >
          <Printer className="h-4 w-4" aria-hidden="true" />
          Cetak
        </button>
      </div>

      {error ? (
        <div role="alert" className="print-hide mx-auto mt-8 max-w-lg border border-black bg-white p-5 text-sm">
          <p className="font-semibold">{error}</p>
          <button
            type="button"
            onClick={() => setAttempt((n) => n + 1)}
            className="mt-3 inline-flex min-h-11 items-center gap-2 bg-black px-4 text-xs font-bold text-white"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Coba lagi
          </button>
        </div>
      ) : !tables ? (
        <p className="print-hide p-8 text-center text-sm" aria-busy="true">
          Memuat meja...
        </p>
      ) : visible.length === 0 ? (
        <p className="print-hide p-8 text-center text-sm">
          {only ? `Meja ${only} tidak ditemukan.` : 'Belum ada meja. Atur jumlah meja dulu.'}
        </p>
      ) : (
        <div className="py-6 print:py-0">
          {sheets.map((sheet, si) => (
            <section
              key={si}
              data-sheet
              className="print-sheet mx-auto mb-6 grid bg-white shadow-lg print:mb-0"
              style={{
                width: '210mm',
                height: '297mm',
                padding: '10mm',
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
                    <h1 className="mt-1 text-4xl font-bold leading-none text-black">Meja {table.number}</h1>
                    <TableQr
                      value={url}
                      label={`QR Meja ${table.number}`}
                      className="mt-2"
                      size="55mm"
                    />
                    <p className="mt-1 text-sm font-bold text-black">Scan untuk pesan dari meja</p>
                    <p className="text-[11px] leading-4 text-black">Bayar dari HP: QRIS, e-wallet, atau kartu.</p>
                    <p className="text-[11px] leading-4 text-black">Mau bayar tunai? Pesan langsung di kasir.</p>
                    <p className="mt-1 break-all text-[8px] leading-3 text-black">{url}</p>
                  </article>
                );
              })}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
