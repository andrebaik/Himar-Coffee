import React, { useId } from 'react';

/**
 * Keranjang piknik rotan yang digambar tangan: dua tutup berengsel di tengah, pegangan rotan dililit,
 * badan anyaman helai demi helai (bukan pola kotak-kotak).
 * open: tutup terangkat ke kiri dan kanan seperti keranjang yang dibuka.
 */
export default function BasketIcon({ open = false, className = '' }) {
  const id = useId().replace(/:/g, '');
  const weave = `weave-${id}`;
  const strand = `strand-${id}`;
  const lid = `lid-${id}`;

  return (
    <svg viewBox="0 0 48 42" className={`basket-icon ${open ? 'is-open' : ''} ${className}`} aria-hidden="true" fill="none">
      <defs>
        <linearGradient id={strand} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e2b77c" />
          <stop offset="0.55" stopColor="#b9834a" />
          <stop offset="1" stopColor="#7c4f27" />
        </linearGradient>
        <linearGradient id={lid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e8c08a" />
          <stop offset="1" stopColor="#a06a36" />
        </linearGradient>
        {/* Helai anyaman: baris bergeser setengah, celah gelap jadi tiang rotan */}
        <pattern id={weave} width="8" height="4.4" patternUnits="userSpaceOnUse">
          <rect width="8" height="4.4" fill="#5a3518" />
          <rect x="0.5" y="0.35" width="7" height="1.7" rx="0.85" fill={`url(#${strand})`} />
          <rect x="-3.5" y="2.55" width="7" height="1.7" rx="0.85" fill={`url(#${strand})`} />
          <rect x="4.5" y="2.55" width="7" height="1.7" rx="0.85" fill={`url(#${strand})`} />
        </pattern>
      </defs>

      {/* Pegangan: batang gelap dililit rotan terang */}
      <path d="M13 19 C 13 3, 35 3, 35 19" stroke="#5a3518" strokeWidth="3.6" strokeLinecap="round" />
      <path d="M13 19 C 13 3, 35 3, 35 19" stroke="#d9aa6c" strokeWidth="2" strokeLinecap="round" strokeDasharray="1.6 1.4" />

      {/* Badan, sedikit mengecil ke bawah seperti keranjang sungguhan */}
      <path d="M6 21 H42 L38.6 37.2 C 38.3 38.9 37.2 40 35.4 40 H12.6 C 10.8 40 9.7 38.9 9.4 37.2 Z" fill={`url(#${weave})`} />
      <path d="M6 21 H42 L38.6 37.2 C 38.3 38.9 37.2 40 35.4 40 H12.6 C 10.8 40 9.7 38.9 9.4 37.2 Z" stroke="#4a2b12" strokeWidth="0.8" />

      {/* Tutup kiri dan kanan, berengsel di tengah */}
      <g className="basket-icon-lid basket-icon-lid-left">
        <rect x="4.5" y="17.4" width="19.3" height="4" rx="1.4" fill={`url(#${lid})`} stroke="#4a2b12" strokeWidth="0.8" />
      </g>
      <g className="basket-icon-lid basket-icon-lid-right">
        <rect x="24.2" y="17.4" width="19.3" height="4" rx="1.4" fill={`url(#${lid})`} stroke="#4a2b12" strokeWidth="0.8" />
      </g>
      {/* Engsel tengah */}
      <rect x="22.6" y="16.9" width="2.8" height="5" rx="1" fill="#4a2b12" />
    </svg>
  );
}
