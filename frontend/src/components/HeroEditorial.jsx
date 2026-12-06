import React, { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Clock3, Coffee, MapPin, MessageCircle, ShoppingBag, Store } from 'lucide-react';
import { m, useMotionTemplate, useMotionValue, useReducedMotion, useSpring } from 'motion/react';

const ease = [0.16, 1, 0.3, 1];

export default function HeroEditorial({ onOpenChat }) {
  const rootRef = useRef(null);
  const reduceMotion = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const smoothX = useSpring(x, { stiffness: 380, damping: 36 });
  const smoothY = useSpring(y, { stiffness: 380, damping: 36 });
  const mask = useMotionTemplate`radial-gradient(circle 125px at ${smoothX}px ${smoothY}px, #000 98%, transparent 100%)`;

  useEffect(() => {
    const root = rootRef.current;
    if (!root || reduceMotion) return undefined;

    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const handleMove = (event) => {
      if (!finePointer.matches) return;
      const bounds = root.getBoundingClientRect();
      x.set(event.clientX - bounds.left);
      y.set(event.clientY - bounds.top);
      root.classList.add('himar-ink-active');
    };
    const handleLeave = () => root.classList.remove('himar-ink-active');

    root.addEventListener('pointermove', handleMove, { passive: true });
    root.addEventListener('pointerleave', handleLeave);
    return () => {
      root.removeEventListener('pointermove', handleMove);
      root.removeEventListener('pointerleave', handleLeave);
      root.classList.remove('himar-ink-active');
    };
  }, [reduceMotion, x, y]);

  const entrance = (delay) => ({
    initial: reduceMotion ? false : { opacity: 0, y: 22 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: reduceMotion ? 0 : 0.75, delay: reduceMotion ? 0 : delay, ease },
  });

  return (
    <div ref={rootRef} className="himar-editorial relative">
      <m.span {...entrance(0)} className="eyebrow">Kedai kopi di Tarogong Kidul</m.span>

      <h1 className="display-title text-balance mt-6">
        <span className="himar-ink-title relative block">
          <m.span {...entrance(0.1)} className="block">Tempat singgah untuk</m.span>
          <m.span {...entrance(0.2)} className="relative inline-block italic text-terracotta">
            minum pelan.
            <svg className="absolute -bottom-2 left-0 h-3 w-full text-terracotta/30" viewBox="0 0 200 12" fill="none" preserveAspectRatio="none" aria-hidden="true">
              <path d="M2 9C50 2 150 2 198 9" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
            </svg>
          </m.span>
          <m.span aria-hidden="true" className="himar-ink-outline pointer-events-none absolute inset-0" style={{ maskImage: mask, WebkitMaskImage: mask }}>
            <span className="block">Tempat singgah untuk</span>
            <span className="inline-block italic">minum pelan.</span>
          </m.span>
        </span>
      </h1>

      <m.p {...entrance(0.3)} className="mt-6 max-w-lg text-base leading-8 text-muted md:text-lg">
        Himar menyajikan kopi, makanan, dan ruang untuk bertemu di Tarogong Kidul — dari pagi yang pelan sampai malam yang hangat.
      </m.p>

      <m.div {...entrance(0.4)} className="mt-8 flex flex-wrap items-center gap-3">
        <Link to="/menu" className="btn btn-primary btn-lg himar-ink-cta">
          <Coffee className="h-4 w-4" aria-hidden="true" />
          Jelajahi menu
          <span className="himar-ink-cta-fill" aria-hidden="true" />
        </Link>
        <button type="button" onClick={onOpenChat} className="btn btn-outline btn-lg">
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          Tanya barista
        </button>
      </m.div>

      <m.div {...entrance(0.5)} className="mt-9 flex flex-wrap gap-x-7 gap-y-3 border-t border-line pt-6 text-xs text-muted">
        <span className="flex items-center gap-2"><Clock3 className="h-4 w-4 text-terracotta" aria-hidden="true" />Buka setiap hari, 10.00–22.00</span>
        <span className="flex items-center gap-2"><MapPin className="h-4 w-4 text-terracotta" aria-hidden="true" />Tarogong Kidul, Garut</span>
        <span className="flex items-center gap-2"><Store className="h-4 w-4 text-terracotta" aria-hidden="true" />Pickup & Himar Delivery</span>
      </m.div>
    </div>
  );
}
