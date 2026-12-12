import React from 'react';

// Pembatas bergelombang seperti permukaan kopi yang dituang.
// Lapisan depan memakai warna bagian bawah; lapisan belakang yang tipis
// memberi kesan cairan yang berlapis (espresso → crema → susu).
const COLORS = {
  roast: 'var(--roast)',
  crema: 'var(--crema)',
  sand: 'var(--sand)',
  deep: 'var(--color-roast-deep)',
};

const SHAPES = {
  // Naik pelan di tengah lalu turun, mirip contoh: kiri rendah, tengah tinggi.
  pour: {
    back: 'M0,62 C180,30 360,22 560,40 C760,58 930,88 1120,70 C1260,57 1360,38 1440,44 L1440,124 L0,124 Z',
    front: 'M0,78 C200,58 380,40 600,52 C820,64 960,98 1160,86 C1290,78 1380,62 1440,64 L1440,124 L0,124 Z',
  },
  // Kebalikannya: ombak lebih banyak di kiri.
  swirl: {
    back: 'M0,48 C140,70 300,92 500,78 C700,64 860,30 1060,34 C1240,38 1360,60 1440,70 L1440,124 L0,124 Z',
    front: 'M0,66 C160,86 320,104 520,94 C720,84 880,52 1080,54 C1250,56 1370,76 1440,84 L1440,124 L0,124 Z',
  },
};

export default function WaveDivider({ from = 'roast', to = 'crema', shape = 'pour', flip = false }) {
  const path = SHAPES[shape] ?? SHAPES.pour;
  return (
    <div aria-hidden="true" className="relative z-[1] leading-[0]" style={{ background: COLORS[from] }}>
      <svg
        viewBox="0 0 1440 120"
        overflow="visible"
        preserveAspectRatio="none"
        className={`-mb-[3px] block h-[clamp(2.75rem,7vw,6.5rem)] w-full ${flip ? '-scale-x-100' : ''}`}
      >
        <path d={path.back} fill={COLORS[to]} opacity="0.45" />
        <path d={path.front} fill={COLORS[to]} />
        {/* Garis busa tipis di permukaan, seperti tepi crema */}
        <path
          d={path.front.split(' L1440,124')[0]}
          fill="none"
          stroke="var(--sand)"
          strokeOpacity="0.28"
          strokeWidth="1.5"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </div>
  );
}
