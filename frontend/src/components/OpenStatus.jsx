import React, { useEffect, useState } from 'react';
import { getWibOpenStatus } from '../lib/hours.js';

export function useOpenStatus() {
  const [status, setStatus] = useState(() => getWibOpenStatus());
  useEffect(() => {
    const id = setInterval(() => setStatus(getWibOpenStatus()), 60_000);
    return () => clearInterval(id);
  }, []);
  return status;
}

export default function OpenStatus({ className = '', compact = false }) {
  const status = useOpenStatus();
  return (
    <span className={`items-center gap-2 text-sm ${className || 'inline-flex'}`}>
      {/* Berlian kecil dari logo Himar: terisi saat buka, garis saat tutup */}
      <svg viewBox="0 0 12 14" aria-hidden="true" className="h-3.5 w-3 shrink-0" strokeLinejoin="round">
        <path
          d="M3 1 H9 L11.5 4.6 L6 13 L0.5 4.6 Z"
          fill={status.isOpen ? 'var(--facet)' : 'none'}
          stroke={status.isOpen ? 'var(--facet)' : 'var(--husk)'}
          strokeWidth="1.1"
        />
        <path
          d="M0.5 4.6 H11.5 M4.3 1 L3.5 4.6 L6 13 L8.5 4.6 L7.7 1"
          fill="none"
          stroke={status.isOpen ? 'var(--roast)' : 'var(--husk)'}
          strokeOpacity={status.isOpen ? 0.55 : 0.6}
          strokeWidth="0.8"
        />
      </svg>
      <span className={status.isOpen ? 'text-foam' : 'text-husk'}>{compact ? status.short : status.label}</span>
    </span>
  );
}
