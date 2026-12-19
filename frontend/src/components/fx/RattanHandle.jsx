import React, { useId } from 'react';

/**
 * Pegangan keranjang: lengkung yang diisi foto anyaman rotan asli (public/photos/anyaman-rotan.jpg),
 * dengan tepi gelap dan kilap tipis. Dipakai panel keranjang dan tombol keranjang di navbar.
 */
export default function RattanHandle({ className = '', thick = false }) {
  // thick: untuk ukuran kecil (tombol), supaya pegangan tidak jadi garis tipis.
  const [outer, inner] = thick ? [16, 11] : [15, 11];
  // Versi tebal memakai bidang yang lebih sempit supaya lengkungnya tinggi dan terbaca di ukuran kecil.
  const viewBox = thick ? '0 0 120 70' : '0 0 200 50';
  const id = useId().replace(/:/g, '');
  const arc = thick ? 'M18 70 C 18 6, 102 6, 102 70' : 'M26 50 C 26 4, 174 4, 174 50';
  return (
    <svg aria-hidden="true" viewBox={viewBox} className={className} fill="none">
      <defs>
        <pattern id={`rattan-${id}`} width="200" height="250" patternUnits="userSpaceOnUse">
          <image href="/photos/anyaman-rotan.jpg" width="200" height="250" preserveAspectRatio="xMidYMid slice" />
        </pattern>
      </defs>
      <path d={arc} stroke="#3b2210" strokeWidth={outer} strokeLinecap="round" />
      <path d={arc} stroke={`url(#rattan-${id})`} strokeWidth={inner} strokeLinecap="round" />
      <path d={arc} stroke="#fff3dc" strokeOpacity="0.22" strokeWidth="2.5" strokeLinecap="round" transform="translate(0 -3)" />
    </svg>
  );
}
