import React from 'react';
import { Minus, Plus } from 'lucide-react';

export default function QuantityStepper({ value, onDecrement, onIncrement, min = 1, max = 200, label = 'jumlah', size = 'md', tone = 'night' }) {
  const btn = size === 'sm' ? 'h-9 w-9' : 'h-11 w-11';
  // tone="paper": untuk latar kertas sand (keranjang bergaya kantong).
  const paper = tone === 'paper';
  const btnTone = paper ? 'text-roast hover:bg-roast/10' : 'text-sand hover:bg-sand/10';
  return (
    <div className={`inline-flex items-center rounded-full border ${paper ? 'border-roast/25' : 'border-line-strong'}`}>
      <button
        type="button"
        onClick={onDecrement}
        disabled={value <= min && min > 0}
        className={`${btn} inline-flex items-center justify-center rounded-full transition-colors disabled:opacity-35 ${btnTone}`}
        aria-label={`Kurangi ${label}`}
      >
        <Minus className="h-4 w-4" aria-hidden="true" />
      </button>
      <span className={`min-w-9 text-center font-semibold tabular-nums ${paper ? 'text-roast' : 'text-foam'}`} aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        onClick={onIncrement}
        disabled={value >= max}
        className={`${btn} inline-flex items-center justify-center rounded-full transition-colors disabled:opacity-35 ${btnTone}`}
        aria-label={`Tambah ${label}`}
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
