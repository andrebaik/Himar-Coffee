import React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

// Angka yang berganti dengan geser vertikal kecil, supaya perubahan jumlah terlihat tanpa mencolok.
export default function CountNumber({ value, className = '' }) {
  const reduce = useReducedMotion();
  if (reduce) return <span className={`tabular-nums ${className}`}>{value}</span>;
  return (
    <span className={`relative inline-flex overflow-hidden tabular-nums ${className}`}>
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={value}
          initial={{ y: 6, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -6, opacity: 0 }}
          transition={{ duration: 0.16, ease: 'easeOut' }}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
