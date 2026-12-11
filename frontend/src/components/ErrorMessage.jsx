import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

export default function ErrorMessage({
  message = 'Gagal memuat data dari server.',
  onRetry,
}) {
  return (
    <div
      className="craft-ui-layer mx-auto my-8 max-w-xl border border-black bg-[#fffbf2] px-6 py-9 text-center"
      role="alert"
    >
      <AlertCircle className="mx-auto mb-4 h-7 w-7 text-black" aria-hidden="true" />
      <h3
        className="text-3xl uppercase leading-none tracking-[0.04em] text-black"
        style={{ fontFamily: 'var(--craft-font-display)' }}
      >
        Data belum bisa dimuat
      </h3>
      <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-[#444444]">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-6 inline-flex min-h-11 items-center gap-2 border border-black bg-black px-5 text-xs font-bold uppercase tracking-[0.14em] text-white transition hover:bg-[#fffbf2] hover:text-black"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Coba lagi
        </button>
      )}
    </div>
  );
}
