import React from 'react';
import { Minus, Plus } from 'lucide-react';

export default function QuantityStepper({ value, onDecrement, onIncrement, min = 1, max = 200, label = 'jumlah', size = 'md' }) {
  const btn = size === 'sm' ? 'h-9 w-9' : 'h-11 w-11';
  return (
    <div className="inline-flex items-center rounded-full border border-line-strong">
      <button
        type="button"
        onClick={onDecrement}
        disabled={value <= min && min > 0}
        className={`${btn} inline-flex items-center justify-center rounded-full text-sand transition-colors hover:bg-sand/10 disabled:opacity-35`}
        aria-label={`Kurangi ${label}`}
      >
        <Minus className="h-4 w-4" aria-hidden="true" />
      </button>
      <span className="min-w-9 text-center font-semibold tabular-nums text-foam" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        onClick={onIncrement}
        disabled={value >= max}
        className={`${btn} inline-flex items-center justify-center rounded-full text-sand transition-colors hover:bg-sand/10 disabled:opacity-35`}
        aria-label={`Tambah ${label}`}
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
