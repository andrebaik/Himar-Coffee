import React, { useId } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import CountNumber from './CountNumber.jsx';

// Kontrol segmen dengan penanda yang bergeser ke pilihan aktif (pola "animated tabs").
// role="tablist" memakai role=tab + aria-selected; selain itu tombol dengan aria-pressed.
export default function AdmSegmented({ items, value, onChange, ariaLabel, role = 'group', className = '', buttonClassName = '' }) {
  const id = useId();
  const reduce = useReducedMotion();
  const isTabs = role === 'tablist';

  return (
    <div className={`adm-seg ${className}`} data-animated role={role} aria-label={ariaLabel}>
      {items.map((item) => {
        const active = item.value === value;
        const state = isTabs ? { role: 'tab', 'aria-selected': active } : { 'aria-pressed': active };
        return (
          <button
            key={item.value}
            type="button"
            {...state}
            onClick={() => onChange(item.value)}
            className={`relative ${buttonClassName}`}
          >
            {active && (
              <motion.span
                data-seg-indicator
                layoutId={`seg-${id}`}
                transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 520, damping: 40, mass: 0.7 }}
                className="adm-seg-indicator"
                aria-hidden="true"
              />
            )}
            <span className="relative z-[1]">{item.label}</span>
            {item.count !== undefined && <CountNumber value={item.count} className="relative z-[1] text-husk" />}
          </button>
        );
      })}
    </div>
  );
}
