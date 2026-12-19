import React from 'react';
import { HOURS_LINES } from '../lib/hours.js';

// Jadwal buka dua baris: hari di kiri, jam di kanan.
export default function HoursList({ className = '', timeClassName = '' }) {
  return (
    <span className={`grid w-fit grid-cols-[auto_auto] gap-x-5 gap-y-1 ${className}`}>
      {HOURS_LINES.map((line) => (
        <React.Fragment key={line.days}>
          <span>{line.days}</span>
          <span className={`tabular-nums ${timeClassName}`}>{line.time}</span>
        </React.Fragment>
      ))}
    </span>
  );
}
