import React, { useEffect, useRef, useState } from 'react';

const observerRegistry = new Map();

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const getSharedObserver = (threshold) => {
  const key = String(threshold);
  if (observerRegistry.has(key)) return observerRegistry.get(key);

  const callbacks = new Map();
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const cb = callbacks.get(entry.target);
        if (cb) {
          cb();
          callbacks.delete(entry.target);
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold, rootMargin: '0px 0px -36px 0px' }
  );

  const entry = { observer, callbacks };
  observerRegistry.set(key, entry);
  return entry;
};

/**
 * Mengelola siklus mount/unmount dengan fase enter dan exit agar drawer/modal
 * dapat beranimasi keluar sebelum dilepas dari DOM.
 */
export function usePresence(isOpen, exitDurationMs = 340) {
  const [shouldRender, setShouldRender] = useState(Boolean(isOpen));
  const [isEntered, setIsEntered] = useState(Boolean(isOpen));

  useEffect(() => {
    let raf1 = 0;
    let raf2 = 0;
    let timer = 0;

    if (isOpen) {
      setShouldRender(true);
      raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => {
          setIsEntered(true);
        });
      });
    } else {
      setIsEntered(false);
      timer = window.setTimeout(() => {
        setShouldRender(false);
      }, exitDurationMs);
    }

    return () => {
      if (raf1) cancelAnimationFrame(raf1);
      if (raf2) cancelAnimationFrame(raf2);
      if (timer) clearTimeout(timer);
    };
  }, [isOpen, exitDurationMs]);

  return { shouldRender, isEntered };
}

/**
 * Mengungkap elemen dengan animasi halus saat masuk viewport memakai
 * IntersectionObserver bersama.
 */
export function Reveal({
  as: Component = 'div',
  variant = 'up',
  delay = 0,
  threshold = 0.12,
  className = '',
  style,
  children,
  ...rest
}) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(
    () => prefersReducedMotion() || typeof IntersectionObserver === 'undefined'
  );

  useEffect(() => {
    if (visible) return undefined;
    const el = ref.current;
    if (!el) return undefined;

    if (prefersReducedMotion() || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return undefined;
    }

    const { observer, callbacks } = getSharedObserver(threshold);
    callbacks.set(el, () => setVisible(true));
    observer.observe(el);

    return () => {
      callbacks.delete(el);
      observer.unobserve(el);
    };
  }, [visible, threshold]);

  return (
    <Component
      ref={ref}
      style={{ '--reveal-delay': `${delay}ms`, ...style }}
      className={`reveal-item reveal-${variant} ${visible ? 'is-visible' : ''} ${className}`}
      {...rest}
    >
      {children}
    </Component>
  );
}

const defaultMarqueeItems = [
  'HIMAR COFFEE GARUT',
  'THE LOST SHEEP',
  'MERRY GLOSS',
  'RACIKAN SEGAR SETIAP HARI',
  'HIMAR DELIVERY GARUT',
  'PEMBAYARAN QRIS INSTAN',
  'JL. PATRIOT NO. 12 · 10.00–22.00 WIB',
];

/**
 * Pita ticker editorial bergerak mulus untuk ritme visual antar-bagian.
 */
export function EditorialMarquee({ items = defaultMarqueeItems, tone = 'dark', className = '' }) {
  const isDark = tone === 'dark';

  const renderSequence = (hidden = false) => (
    <div
      className="flex shrink-0 items-center gap-8 pr-8"
      aria-hidden={hidden || undefined}
    >
      {items.map((text, idx) => (
        <span key={`${text}-${idx}`} className="inline-flex items-center gap-8 whitespace-nowrap">
          <span className="text-[0.66rem] font-bold uppercase tracking-[0.24em]">{text}</span>
          <span
            className={`text-[0.55rem] ${isDark ? 'text-[#e08b65]' : 'text-[#b5451d]'}`}
            aria-hidden="true"
          >
            ◆
          </span>
        </span>
      ))}
    </div>
  );

  return (
    <div
      className={`marquee-shell overflow-hidden border-y py-3.5 ${
        isDark
          ? 'border-[#f3ece0]/15 bg-[#1a110c] text-[#f3ece0]/78'
          : 'border-[#d3c3ad] bg-[#e6dac6] text-[#1a110c]/80'
      } ${className}`}
    >
      <div className="marquee-track">
        {renderSequence(false)}
        {renderSequence(true)}
      </div>
    </div>
  );
}
