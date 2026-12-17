import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useIsPresent, useReducedMotion } from 'motion/react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { photoAlt } from './GalleryGrid.jsx';

const SWIPE_THRESHOLD = 80;

export default function Lightbox({ photos, index, onClose, onIndexChange }) {
  const reduceMotion = useReducedMotion();
  const isPresent = useIsPresent();
  const dialogRef = useRef(null);
  const closeRef = useRef(null);
  const directionRef = useRef(0);
  const photo = photos[index];
  const total = photos.length;

  const go = (step) => {
    if (total < 2) return;
    directionRef.current = step;
    onIndexChange((index + step + total) % total);
  };

  // Kunci scroll halaman dan pindahkan fokus ke dialog; kembalikan saat ditutup.
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    // Saat sedang memudar keluar, tombol keyboard tidak boleh membuka/menutup lagi.
    if (!isPresent) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowRight') {
        go(1);
      } else if (e.key === 'ArrowLeft') {
        go(-1);
      } else if (e.key === 'Tab') {
        // Fokus tetap di dalam dialog.
        // Hanya tombol yang terlihat (panah disembunyikan di layar sempit).
        const focusables = Array.from(
          dialogRef.current?.querySelectorAll('button:not([disabled])') || []
        ).filter((el) => el.offsetParent !== null);
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (!dialogRef.current.contains(document.activeElement)) {
          e.preventDefault();
          first.focus();
        } else if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  });

  if (!photo) return null;

  const offset = reduceMotion ? 0 : 60;
  const variants = {
    enter: (dir) => ({ opacity: 0, x: dir * offset }),
    center: { opacity: 1, x: 0 },
    exit: (dir) => ({ opacity: 0, x: dir * -offset }),
  };

  return createPortal(
    <motion.div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Tampilan penuh foto galeri"
      className="fixed inset-0 z-[60] flex flex-col bg-roast-deep/95 text-foam backdrop-blur-sm"
      initial={reduceMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={reduceMotion ? undefined : { opacity: 0 }}
      transition={{ duration: 0.25 }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex items-center justify-between px-4 pt-[max(1rem,env(safe-area-inset-top))] sm:px-6">
        <p className="text-sm tabular-nums text-husk" aria-live="polite">
          {index + 1} / {total}
        </p>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line-strong text-sand hover:bg-crema"
          aria-label="Tutup tampilan penuh"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <div
        className="relative flex min-h-0 flex-1 items-center justify-center px-4 py-4 sm:px-20"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <AnimatePresence initial={false} custom={directionRef.current} mode="popLayout">
          <motion.img
            key={photo.id}
            src={photo.image_url}
            alt={photoAlt(photo)}
            custom={directionRef.current}
            variants={variants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: reduceMotion ? 0 : 0.3, ease: [0.16, 1, 0.3, 1] }}
            drag={total > 1 ? 'x' : false}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.5}
            onDragEnd={(_, info) => {
              if (info.offset.x <= -SWIPE_THRESHOLD) go(1);
              else if (info.offset.x >= SWIPE_THRESHOLD) go(-1);
            }}
            draggable={false}
            className="max-h-full max-w-full touch-pan-y select-none rounded-[var(--radius-card)] object-contain"
          />
        </AnimatePresence>

        {total > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              className="absolute left-3 top-1/2 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-line-strong bg-roast/70 text-sand hover:bg-crema sm:inline-flex"
              aria-label="Foto sebelumnya"
            >
              <ChevronLeft className="h-6 w-6" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              className="absolute right-3 top-1/2 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-line-strong bg-roast/70 text-sand hover:bg-crema sm:inline-flex"
              aria-label="Foto berikutnya"
            >
              <ChevronRight className="h-6 w-6" aria-hidden="true" />
            </button>
          </>
        )}
      </div>

      <div className="min-h-16 px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-center sm:px-6">
        {photo.caption && <p className="mx-auto max-w-[60ch] break-words text-foam/85">{photo.caption}</p>}
        {total > 1 && <p className="mt-1 text-xs text-husk sm:hidden">Geser untuk foto lain</p>}
      </div>
    </motion.div>,
    document.body
  );
}
