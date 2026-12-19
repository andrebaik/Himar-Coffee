import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { getTableByCode } from '../api/tables.js';
import { useTableSession } from '../features/table/TableSessionContext.jsx';

export default function TableEntry() {
  const { code } = useParams();
  const navigate = useNavigate();
  const { setTable } = useTableSession();
  const [state, setState] = useState('loading'); // loading | closed | unknown | network
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    document.title = 'Pesan dari meja | Himar Coffee Garut';
  }, []);

  useEffect(() => {
    let active = true;
    setState('loading');
    getTableByCode(code)
      .then((data) => {
        if (!active) return;
        if (!data?.dine_in_enabled) {
          setState('closed');
          return;
        }
        setTable({ code, number: data.table_number });
        toast.success(`Kamu di Meja ${data.table_number}. Pilih menu, bayar dari HP, pesanan diantar ke mejamu.`);
        navigate('/menu', { replace: true });
      })
      .catch((err) => {
        if (!active) return;
        setState(err?.response?.status === 404 ? 'unknown' : 'network');
      });
    return () => {
      active = false;
    };
  }, [code, attempt, navigate, setTable]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  if (state === 'loading') {
    return (
      <div className="wrap flex min-h-[50vh] items-center justify-center py-24" aria-busy="true">
        <span className="h-8 w-8 animate-spin rounded-full border-2 border-sand border-t-transparent" />
        <span className="sr-only">Memeriksa meja</span>
      </div>
    );
  }

  const content = {
    closed: {
      title: 'Pesan dari meja sedang ditutup',
      body: 'Kamu tetap bisa melihat menu, lalu pesan langsung di kasir.',
    },
    unknown: {
      title: 'QR meja tidak dikenali',
      body: 'QR ini mungkin sudah diganti. Minta QR terbaru ke barista, atau pesan langsung di kasir.',
    },
    network: {
      title: null,
      body: 'Belum bisa memeriksa meja. Periksa koneksi internet, lalu coba lagi.',
    },
  }[state];

  return (
    <div className="wrap max-w-xl py-24 text-center" role="status">
      {content.title && <h1 className="headline text-4xl">{content.title}</h1>}
      <p className={`mx-auto max-w-md text-husk ${content.title ? 'mt-4' : 'text-lg text-foam'}`}>{content.body}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        {state === 'network' && (
          <button type="button" onClick={retry} className="btn-sand">
            Coba lagi
          </button>
        )}
        <button type="button" onClick={() => navigate('/menu')} className={state === 'network' ? 'btn-ghost' : 'btn-sand'}>
          Lihat menu
        </button>
      </div>
    </div>
  );
}
