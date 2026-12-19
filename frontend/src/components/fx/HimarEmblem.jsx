import React from 'react';
import { EMBLEM_D, EMBLEM_SUBPATHS, EMBLEM_VIEWBOX } from './brandPaths.js';

// Titik tengah berlian di atas kepala domba (koordinat viewBox emblem 1600×1240).
const DIAMOND = { x: 800, y: 282 };

function Sparkle({ x, y, size }) {
  const s = size;
  return (
    <g className="emblem-glint" aria-hidden="true">
      <path
        d={`M ${x} ${y - s} L ${x + s * 0.16} ${y - s * 0.16} L ${x + s} ${y} L ${x + s * 0.16} ${y + s * 0.16} L ${x} ${y + s} L ${x - s * 0.16} ${y + s * 0.16} L ${x - s} ${y} L ${x - s * 0.16} ${y - s * 0.16} Z`}
        fill="var(--facet)"
      />
      <circle cx={x} cy={y} r={s * 0.18} fill="#fff" />
    </g>
  );
}

/**
 * Emblem kepala domba Himar.
 * animated: garis digambar → isian muncul → berlian berkilau sekali.
 */
export default function HimarEmblem({ animated = false, className = '', title = 'Emblem Himar Coffee' }) {
  return (
    <svg
      viewBox={EMBLEM_VIEWBOX}
      className={className}
      role="img"
      aria-label={title}
      xmlns="http://www.w3.org/2000/svg"
    >
      {animated ? (
        <>
          <path className="emblem-fill" d={EMBLEM_D} fillRule="evenodd" />
          <g className="emblem-stroke">
            {EMBLEM_SUBPATHS.map((d, i) => (
              <path key={i} d={d} pathLength="1" vectorEffect="non-scaling-stroke" />
            ))}
          </g>
          <Sparkle x={DIAMOND.x} y={DIAMOND.y} size={150} />
        </>
      ) : (
        <path d={EMBLEM_D} fill="currentColor" fillRule="evenodd" />
      )}
    </svg>
  );
}
