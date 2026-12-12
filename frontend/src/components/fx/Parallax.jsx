import React, { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';

/**
 * Pembungkus parallax berbasis scroll.
 * - y / x: geseran (px) dari saat elemen masuk layar sampai keluar, [awal, akhir].
 * - rotate, opacity: opsional, [awal, akhir].
 * - offset: rentang scroll useScroll; default dari masuk bawah sampai keluar atas.
 * Mati total saat prefers-reduced-motion.
 */
export default function Parallax({
  y = [0, 0],
  x = [0, 0],
  rotate = [0, 0],
  opacity = [1, 1],
  offset = ['start end', 'end start'],
  className = '',
  children,
}) {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset });
  const ty = useTransform(scrollYProgress, [0, 1], y);
  const tx = useTransform(scrollYProgress, [0, 1], x);
  const tr = useTransform(scrollYProgress, [0, 1], rotate);
  const to = useTransform(scrollYProgress, [0, 1], opacity);

  return (
    <div ref={ref} className={className}>
      <motion.div style={reduce ? undefined : { y: ty, x: tx, rotate: tr, opacity: to }}>{children}</motion.div>
    </div>
  );
}
