import React from 'react';

/**
 * Gambar garis tipis (digambar sendiri) penghias judul kategori di halaman Menu.
 * Hanya hiasan: disembunyikan dari pembaca layar. Ukuran, warna, dan posisi diatur
 * di pages.css (.craft-menu-sketch) dan disembunyikan di HP lewat mobile.css.
 */
const SKETCHES = {
  bottle: {
    viewBox: '0 0 92 140',
    content: (
      <>
        <path d="M40 14v14c0 8-12 12-12 26v72c0 4 3 7 7 7h22c4 0 7-3 7-7V54c0-14-12-18-12-26V14" />
        <rect x="38" y="6" width="16" height="8" rx="1.5" />
        <rect x="33" y="70" width="26" height="34" rx="2" />
        <circle cx="46" cy="84" r="6" />
        <path d="M40 96h12M44 18v8M57 108l4-4M57 114l4-4M57 120l4-4M57 126l4-4" />
      </>
    ),
  },
  dripper: {
    viewBox: '0 0 100 130',
    content: (
      <>
        <path d="M12 16h76" />
        <path d="M18 16l20 44h24l20-44" />
        <path d="M34 20l10 36M50 20v36M66 20l-10 36" />
        <path d="M79 22c10-2 14 8 9 15-2 3-10 5-17 5" />
        <path d="M34 60h32v6H34z" />
        <path d="M30 66c-8 4-12 12-12 24v18c0 10 12 14 32 14s32-4 32-14V90c0-12-4-20-12-24" />
        <path d="M24 92c8 4 44 4 52 0M26 100l4 4M26 108l4 4" />
      </>
    ),
  },
  cup: {
    viewBox: '0 0 110 100',
    content: (
      <>
        <path d="M42 30c-6-7 6-11 0-20M56 30c-6-7 6-11 0-20M70 30c-6-7 6-11 0-20" />
        <path d="M22 40h70v6c0 22-14 36-35 36S22 68 22 46z" />
        <path d="M92 50c10-1 15 5 14 12-1 8-9 12-17 10" />
        <ellipse cx="57" cy="86" rx="46" ry="7" />
        <path d="M30 52c2 10 8 18 16 22M34 50c2 8 6 14 12 18" />
      </>
    ),
  },
  teapot: {
    viewBox: '0 0 120 100',
    content: (
      <>
        <path d="M30 60c0-18 14-28 30-28s30 10 30 28-14 30-30 30-30-12-30-30z" />
        <path d="M44 34c2-8 30-8 32 0" />
        <circle cx="60" cy="22" r="4" />
        <path d="M60 26v3" />
        <path d="M31 54c-10-2-17-10-23-22 8 2 15 7 22 15" />
        <path d="M89 48c12-4 21 3 19 15-2 10-10 14-19 12" />
        <path d="M40 66c3 9 9 15 17 18M45 60c2 7 6 12 12 15" />
        <path d="M48 89l-2 5h28l-2-5" />
      </>
    ),
  },
  bowl: {
    viewBox: '0 0 110 100',
    content: (
      <>
        <path d="M64 26l40-18M66 32l42-14" />
        <path d="M16 50c4-18 74-18 78 0" />
        <path d="M30 40c2-2 4-2 6 0M48 36c2-2 4-2 6 0M66 38c2-2 4-2 6 0M40 46c2-2 4-2 6 0M58 44c2-2 4-2 6 0" />
        <path d="M10 50h90c0 22-18 38-45 38S10 72 10 50z" />
        <path d="M42 88l-2 8h30l-2-8" />
        <path d="M20 62c4 10 12 18 22 22" />
      </>
    ),
  },
  croissant: {
    viewBox: '0 0 100 70',
    content: (
      <>
        <path d="M6 56C12 28 32 14 50 14s38 14 44 42c-10-8-26-14-44-14S16 48 6 56z" />
        <path d="M24 26c4 8 6 14 4 20M38 18c3 9 4 17 2 24M62 18c-3 9-4 17-2 24M76 26c-4 8-6 14-4 20" />
      </>
    ),
  },
  beans: {
    viewBox: '0 0 90 72',
    content: (
      <>
        <g transform="translate(24 42) rotate(-25)">
          <ellipse rx="10" ry="15" />
          <path d="M0-14c-6 7 6 21 0 28" />
        </g>
        <g transform="translate(56 26) rotate(35)">
          <ellipse rx="9" ry="13.5" />
          <path d="M0-12.5c-5 6 5 19 0 25" />
        </g>
        <g transform="translate(66 56) rotate(-70)">
          <ellipse rx="8" ry="12" />
          <path d="M0-11c-4 5 4 17 0 22" />
        </g>
      </>
    ),
  },
};

// Kategori tanpa gambar khusus memakai biji kopi
const CATEGORY_SKETCH = {
  'Signature Coffee': 'bottle',
  'Coffee Based': 'dripper',
  'Mocktail Coffee': 'dripper',
  'Milky Based': 'cup',
  'Tea Based': 'teapot',
  'Main Course': 'bowl',
  'Sweet Bites': 'croissant',
};

export default function MenuSketch({ category, side = 'right' }) {
  const sketch = SKETCHES[CATEGORY_SKETCH[category] || 'beans'];
  const [, , width, height] = sketch.viewBox.split(' ').map(Number);

  return (
    <span
      className={`craft-menu-sketch is-${side}`}
      style={{ '--sketch-ratio': width / height }}
      aria-hidden="true"
    >
      <svg
        viewBox={sketch.viewBox}
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        focusable="false"
      >
        {sketch.content}
      </svg>
    </span>
  );
}
