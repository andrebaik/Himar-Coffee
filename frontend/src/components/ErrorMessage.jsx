import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

export default function ErrorMessage({
  message = 'Gagal memuat data dari server.',
  onRetry,
}) {
  return (
    <div className="mx-auto my-8 flex max-w-xl flex-col items-center rounded-[1.75rem] border border-terracotta/20 bg-terracotta/5 px-6 py-10 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-surface shadow-soft">
        <AlertCircle className="h-6 w-6 text-terracotta" aria-hidden="true" />
      </span>
      <h3 className="mt-5 font-display text-2xl text-espresso">Data belum bisa dimuat</h3>
      <p className="mx-auto mt-2 max-w-md text-sm leading-7 text-muted">{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn btn-dark btn-sm mt-6">
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Coba lagi
        </button>
      )}
    </div>
  );
}
