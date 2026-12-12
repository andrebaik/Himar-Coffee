import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring } from 'motion/react';
import { Plus } from 'lucide-react';
import { formatRupiah } from '../../lib/format.js';
import { getMenuImage } from '../../lib/media.js';

// Harga ringkas ala papan kapur: 25000 -> 25k, 250000 -> 250k.
const compactPrice = (n) => {
  const v = Number(n) || 0;
  return v >= 1000 ? `${Math.round(v / 100) / 10}k`.replace('.', ',') : String(v);
};

// Gaya berani (?gaya=berani): judul kategori raksasa, nama menu besar tanpa foto,
// foto melayang mengikuti kursor saat baris disorot (desktop dengan mouse saja).
export default function BoldMenu({ groups, onSelect }) {
  const reduceMotion = useReducedMotion();
  const [hovered, setHovered] = useState(null);
  const [canHover, setCanHover] = useState(false);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 260, damping: 28, mass: 0.6 });
  const sy = useSpring(y, { stiffness: 260, damping: 28, mass: 0.6 });

  useEffect(() => {
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    setCanHover(mq.matches);
    const on = (e) => setCanHover(e.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  const onMove = (e) => {
    x.set(e.clientX + 28);
    y.set(e.clientY - 120);
  };

  const hoveredImg = hovered && getMenuImage(hovered);

  return (
    <div className="wrap grid grid-cols-[minmax(0,1fr)] gap-24 pb-[var(--section-space)] pt-14" onMouseMove={canHover ? onMove : undefined}>
      {groups.map(({ cat, items }) => (
        <section key={cat} aria-labelledby={`berani-${cat}`}>
          <h2
            id={`berani-${cat}`}
            className="display break-words text-[clamp(3rem,9vw,7.5rem)] leading-[0.9] tracking-tight text-sand"
          >
            {cat}
            <sup className="ml-2 align-top text-[0.22em] font-medium tracking-normal text-husk">{items.length}</sup>
          </h2>

          <ul className="mt-8 grid gap-x-16 lg:grid-cols-2">
            {items.map((menu) => {
              const isAvailable = menu.is_available !== false;
              return (
                <li key={menu.id} className={isAvailable ? '' : 'opacity-45'}>
                  <button
                    type="button"
                    onClick={() => isAvailable && onSelect(menu)}
                    onMouseEnter={() => canHover && setHovered(menu)}
                    onMouseLeave={() => setHovered(null)}
                    onFocus={() => setHovered(null)}
                    disabled={!isAvailable}
                    aria-label={isAvailable ? `Pilih ${menu.name}, ${formatRupiah(menu.price)}` : `${menu.name}, sedang habis`}
                    className="group grid w-full grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-6 py-4 text-left disabled:cursor-default"
                  >
                    <span className="headline text-[clamp(1.35rem,2.2vw,1.9rem)] leading-tight text-foam/90 transition-colors duration-300 group-hover:text-sand">
                      {menu.name}
                    </span>
                    <span className="flex items-center gap-2 tabular-nums text-[clamp(1.1rem,1.8vw,1.5rem)] font-semibold text-sand">
                      {isAvailable ? compactPrice(menu.price) : 'habis'}
                      {isAvailable && (
                        <Plus
                          aria-hidden="true"
                          className="h-5 w-5 text-husk transition-transform duration-300 group-hover:rotate-90 group-hover:text-sand"
                        />
                      )}
                    </span>
                    {menu.description && (
                      <span className="col-span-2 mt-1 line-clamp-2 max-w-[60ch] text-sm leading-6 text-husk">{menu.description}</span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      {/* Foto melayang: satu elemen mengikuti kursor; di-portal ke body agar 'fixed' tidak terpengaruh transform halaman */}
      {createPortal(
      <AnimatePresence>
        {canHover && hoveredImg && (
          <motion.div
            key="float"
            aria-hidden="true"
            style={{ x: sx, y: sy }}
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.85, rotate: -6 }}
            animate={reduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1, rotate: -3 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none fixed left-0 top-0 z-50 h-56 w-56 overflow-hidden rounded-[var(--radius-card)] bg-sand"
          >
            <img src={hoveredImg} alt="" className="h-full w-full object-cover mix-blend-multiply" />
          </motion.div>
        )}
      </AnimatePresence>,
      document.body,
      )}
    </div>
  );
}
