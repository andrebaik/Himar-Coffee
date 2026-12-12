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
      <span
        aria-hidden="true"
        className={`h-2 w-2 rounded-full ${status.isOpen ? 'bg-facet shadow-[0_0_0_4px_rgba(191,215,220,0.14)]' : 'bg-husk'}`}
      />
      <span className={status.isOpen ? 'text-foam' : 'text-husk'}>{compact ? status.short : status.label}</span>
    </span>
  );
}
