import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Coffee,
  MapPin,
  Pause,
  Play,
  Star,
} from 'lucide-react';
import ImageWithFallback from './ImageWithFallback.jsx';
import { formatRupiah } from '../lib/format.js';

const AUTOPLAY_MS = 6500;

const atmosphereImage =
  'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1800&q=85';

const menuFallbackImages = [
  'https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=1200&q=85',
  'https://images.unsplash.com/photo-1447933601403-0c6688de566e?auto=format&fit=crop&w=1200&q=85',
];

function usePrefersReducedMotion() {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = () => setPrefersReducedMotion(mediaQuery.matches);

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  return prefersReducedMotion;
}

export default function HeroSlideshow({ menus = [], onSelectMenu }) {
  const prefersReducedMotion = usePrefersReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const touchStart = useRef(null);

  const slides = useMemo(() => {
    const atmosphereSlide = {
      id: 'atmosphere',
      kind: 'atmosphere',
      image: atmosphereImage,
      alt: 'Suasana kedai kopi Himar Coffee Garut',
      kicker: 'Ruang untuk bertemu',
      title: 'Kopi, cerita, dan sore yang panjang.',
      description:
        'Sudut hangat di Tarogong Kidul untuk singgah, bekerja, dan bertemu lagi.',
      note: 'Referensi visual',
      ctaLabel: 'Rencanakan kunjungan',
      ctaTo: '/kunjungi',
    };

    const menuSlides = menus.slice(0, 2).map((menu, index) => ({
      id: `menu-${menu.id}`,
      kind: 'menu',
      menu,
      image: menu.image_url || menuFallbackImages[index % menuFallbackImages.length],
      alt: `Visual ${menu.name}`,
      kicker: menu.category || 'Signature Coffee',
      title: menu.name,
      description:
        menu.description || 'Racikan Himar yang dibuat untuk dinikmati di tempat.',
      price: menu.price,
      isSignature: menu.category === 'Signature Coffee',
      note: 'Pilihan barista',
    }));

    return [atmosphereSlide, ...menuSlides];
  }, [menus]);

  const total = slides.length;
  const activeSlide = slides[Math.min(activeIndex, total - 1)];
  const autoplayEnabled = !prefersReducedMotion && total > 1;
  const paused = !autoplayEnabled || isPaused || isHovered;

  useEffect(() => {
    setActiveIndex((index) => Math.min(index, slides.length - 1));
  }, [slides.length]);

  useEffect(() => {
    if (!autoplayEnabled || paused) return undefined;

    const timer = window.setInterval(() => {
      if (document.hidden) return;
      setActiveIndex((index) => (index + 1) % total);
    }, AUTOPLAY_MS);

    return () => window.clearInterval(timer);
  }, [autoplayEnabled, paused, total, activeIndex]);

  const goTo = (index) => {
    if (total < 2) return;
    setActiveIndex(((index % total) + total) % total);
  };

  const goNext = () => goTo(activeIndex + 1);
  const goPrev = () => goTo(activeIndex - 1);

  const handleKeyDown = (event) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      goNext();
    }
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      goPrev();
    }
  };

  const handleBlur = (event) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setIsHovered(false);
  };

  const handleTouchStart = (event) => {
    const touch = event.touches[0];
    touchStart.current = touch ? { x: touch.clientX, y: touch.clientY } : null;
  };

  const handleTouchEnd = (event) => {
    if (!touchStart.current) return;
    const touch = event.changedTouches[0];
    if (!touch) {
      touchStart.current = null;
      return;
    }

    const deltaX = touch.clientX - touchStart.current.x;
    const deltaY = touch.clientY - touchStart.current.y;
    touchStart.current = null;

    // Hanya anggap swipe jika gerakannya dominan horizontal.
    if (Math.abs(deltaX) < 48 || Math.abs(deltaX) <= Math.abs(deltaY)) return;
    if (deltaX > 0) goPrev();
    else goNext();
  };

  return (
    <section
      className="group relative mx-auto w-full max-w-lg lg:max-w-none"
      aria-roledescription="carousel"
      aria-label="Sorotan Himar"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocusCapture={() => setIsHovered(true)}
      onBlurCapture={handleBlur}
    >
      <div
        className="relative overflow-hidden rounded-[2.25rem] border border-line bg-espresso shadow-lift"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={() => {
          touchStart.current = null;
        }}
      >
        <div className="relative aspect-[4/5] sm:aspect-square">
          {slides.map((slide, index) => {
            const isActive = index === activeIndex;

            return (
              <div
                key={slide.id}
                className={`absolute inset-0 transition-opacity duration-700 ease-out ${
                  isActive ? 'z-0 opacity-100' : 'z-0 opacity-0'
                }`}
                aria-hidden={!isActive}
              >
                <ImageWithFallback
                  src={slide.image}
                  alt={slide.alt}
                  fallbackLabel="Foto Himar"
                  aspectRatio="h-full w-full"
                  className="h-full w-full transition duration-[1100ms] ease-out group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-espresso via-espresso/45 to-espresso/5" />
                <div
                  className="absolute inset-0 bg-gradient-to-r from-espresso/35 via-transparent to-transparent"
                  aria-hidden="true"
                />
              </div>
            );
          })}

          {activeSlide && (
            <div
              key={activeSlide.id}
              className="fade-up absolute inset-0 z-10"
              role="group"
              aria-roledescription="slide"
              aria-label={`${activeIndex + 1} dari ${total}: ${activeSlide.title}`}
            >
              <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-4 sm:p-6">
                <span className="glass inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-espresso">
                  <Coffee className="h-3 w-3 text-terracotta" aria-hidden="true" />
                  Himar Coffee · Garut
                </span>

                {activeSlide.note && (
                  <span className="rounded-full border border-cream/20 bg-espresso/35 px-3 py-2 text-[0.56rem] font-semibold uppercase tracking-[0.12em] text-cream/85 backdrop-blur-md">
                    {activeSlide.note}
                  </span>
                )}
              </div>

              <div className="absolute inset-x-0 bottom-0 p-5 pb-9 sm:p-7 sm:pb-10">
                <div className="max-w-md">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-cream/15 bg-cream/10 px-3 py-1 text-[0.56rem] font-semibold uppercase tracking-[0.16em] text-cream/85 backdrop-blur-md">
                    {activeSlide.kind === 'menu' ? (
                      <Star className="h-3 w-3 text-gold" aria-hidden="true" />
                    ) : (
                      <MapPin className="h-3 w-3 text-gold" aria-hidden="true" />
                    )}
                    {activeSlide.kicker}
                  </span>

                  <h2 className="text-balance mt-3 font-display text-[1.7rem] leading-[1.02] text-cream sm:text-3xl">
                    {activeSlide.title}
                  </h2>
                  <p className="mt-2 line-clamp-2 max-w-sm text-xs leading-6 text-cream/70 sm:text-sm">
                    {activeSlide.description}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-2.5">
                    {activeSlide.kind === 'menu' ? (
                      <>
                        <button
                          type="button"
                          onClick={() => onSelectMenu?.(activeSlide.menu)}
                          className="btn btn-light btn-sm"
                        >
                          Lihat detail menu
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <span className="rounded-full border border-cream/15 bg-cream/10 px-3 py-2 text-[0.66rem] font-semibold text-cream/85 backdrop-blur">
                          Mulai {formatRupiah(activeSlide.price)}
                        </span>
                        {activeSlide.isSignature && (
                          <span className="hidden rounded-full border border-cream/15 bg-cream/10 px-3 py-2 text-[0.58rem] font-medium text-cream/65 backdrop-blur sm:inline-flex">
                            Signature dihitung ganda
                          </span>
                        )}
                      </>
                    ) : (
                      <Link to={activeSlide.ctaTo} className="btn btn-light btn-sm">
                        <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                        {activeSlide.ctaLabel}
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {autoplayEnabled && !paused && (
          <span
            className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-[3px] bg-cream/15"
            aria-hidden="true"
          >
            <span
              key={activeIndex}
              className="hero-progress-fill"
              style={{ animationDuration: `${AUTOPLAY_MS}ms` }}
            />
          </span>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1.5" role="group" aria-label="Pilih slide sorotan">
            {slides.map((slide, index) => (
              <button
                key={slide.id}
                type="button"
                aria-label={`Slide ${index + 1}: ${slide.title}`}
                aria-current={index === activeIndex ? 'true' : undefined}
                onClick={() => goTo(index)}
                className="group/dot flex h-11 w-8 items-center justify-center rounded-full"
              >
                <span
                  className={`block h-2 rounded-full transition-all duration-300 ${
                    index === activeIndex
                      ? 'w-7 bg-terracotta'
                      : 'w-2 bg-espresso/20 group-hover/dot:bg-espresso/40'
                  }`}
                />
              </button>
            ))}
          </div>
          <span className="text-[0.62rem] font-semibold tracking-[0.16em] text-muted">
            {String(activeIndex + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {autoplayEnabled && (
            <button
              type="button"
              className="icon-btn"
              onClick={() => setIsPaused((value) => !value)}
              aria-label={isPaused ? 'Putar slideshow' : 'Jeda slideshow'}
              aria-pressed={isPaused}
            >
              {isPaused ? (
                <Play className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Pause className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          )}
          <button
            type="button"
            className="icon-btn disabled:cursor-not-allowed disabled:opacity-40"
            onClick={goPrev}
            disabled={total < 2}
            aria-label="Slide sebelumnya"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            className="icon-btn disabled:cursor-not-allowed disabled:opacity-40"
            onClick={goNext}
            disabled={total < 2}
            aria-label="Slide berikutnya"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
