import React from 'react';
import RattanHandle from './RattanHandle.jsx';

/**
 * Keranjang mini untuk tombol keranjang: bahan yang sama dengan panel keranjang (pegangan, bibir, dan
 * dinding dari foto anyaman rotan asli), dilihat dari depan. Jumlah item di lencana sudut.
 * size: 'md' (navbar) | 'sm' (bar bawah HP).
 */
export default function RattanBasket({ count = 0, size = 'md', className = '' }) {
  const label = count > 99 ? '99+' : String(count);
  return (
    <span aria-hidden="true" className={`rattan-mini rattan-mini-${size} ${className}`}>
      <RattanHandle thick className="rattan-mini-handle" />
      <span className="rattan-mini-rim" />
      <span className="rattan-mini-body" />
      {count > 0 && (
        <span key={count} className="rattan-mini-count animate-badge-pop tabular-nums">
          {label}
        </span>
      )}
    </span>
  );
}
