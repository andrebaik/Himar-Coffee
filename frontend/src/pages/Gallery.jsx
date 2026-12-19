import React, { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { normalizeError } from '../api/client.js';
import { GALLERY_CATEGORIES, getGallery } from '../api/gallery.js';
import PageHeader from '../components/PageHeader.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';
import GalleryGrid from '../features/gallery/GalleryGrid.jsx';
import Lightbox from '../features/gallery/Lightbox.jsx';

const FILTERS = [{ key: '', label: 'Semua' }, ...GALLERY_CATEGORIES];

function GallerySkeleton() {
  const heights = ['h-72', 'h-52', 'h-64', 'h-56', 'h-80', 'h-48'];
  return (
    <div className="columns-1 gap-4 sm:columns-2 sm:gap-5 lg:columns-3" aria-hidden="true">
      {heights.map((h, i) => (
        <div key={i} className={`skeleton-night mb-4 break-inside-avoid rounded-[var(--radius-card)] sm:mb-5 ${h}`} />
      ))}
    </div>
  );
}

export default function Gallery() {
  const [searchParams, setSearchParams] = useSearchParams();
  const raw = searchParams.get('kategori') || '';
  const category = GALLERY_CATEGORIES.some((c) => c.key === raw) ? raw : '';

  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [openIndex, setOpenIndex] = useState(null);
  const triggerRef = useRef(null);

  // Hanya respons permintaan terakhir yang dipakai, supaya ganti filter cepat tidak tertukar.
  const requestRef = useRef(0);
  const load = async () => {
    const requestId = ++requestRef.current;
    setLoading(true);
    setError(null);
    try {
      const items = await getGallery(category || undefined);
      if (requestId === requestRef.current) setPhotos(items);
    } catch (err) {
      if (requestId === requestRef.current) setError(normalizeError(err).message);
    } finally {
      if (requestId === requestRef.current) setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category]);

  // Daftar berganti (filter baru) → tutup tampilan penuh bila indeksnya tak lagi ada.
  useEffect(() => {
    if (openIndex !== null && openIndex >= photos.length) setOpenIndex(null);
  }, [photos, openIndex]);

  const selectCategory = (key) => {
    setOpenIndex(null);
    setSearchParams(key ? { kategori: key } : {}, { replace: true });
  };

  const openPhoto = (index, el) => {
    triggerRef.current = el;
    setOpenIndex(index);
  };

  const closePhoto = () => {
    setOpenIndex(null);
    // Kembalikan fokus ke foto yang tadi dibuka.
    requestAnimationFrame(() => triggerRef.current?.focus());
  };

  return (
    <>
      <PageHeader title="Galeri" description="Sudut kedai, racikan di meja, dan malam-malam ramai di Himar." />
      <div className="wrap pb-[var(--section-space)] pt-6">
        <LayoutGroup id="gallery-filter">
          <div role="group" aria-label="Saring foto" className="no-scrollbar mt-8 inline-flex max-w-full gap-1 overflow-x-auto rounded-full border border-line-strong p-1">
            {FILTERS.map((f) => {
              const active = category === f.key;
              return (
                <button
                  key={f.key || 'all'}
                  type="button"
                  aria-pressed={active}
                  onClick={() => selectCategory(f.key)}
                  className={`relative min-h-10 shrink-0 rounded-full px-5 font-medium transition-colors duration-300 ${active ? 'text-roast' : 'text-foam/70 hover:text-sand'}`}
                >
                  {active && (
                    <motion.span layoutId="gallery-filter-pill" className="absolute inset-0 rounded-full bg-sand" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />
                  )}
                  <span className="relative">{f.label}</span>
                </button>
              );
            })}
          </div>
        </LayoutGroup>

        <div className="mt-8">
          {error ? (
            <ErrorMessage tone="night" message={error} onRetry={load} />
          ) : loading ? (
            <GallerySkeleton />
          ) : photos.length === 0 ? (
            <EmptyState
              title="Belum ada foto di sini"
              description="Foto baru muncul begitu kami unggah. Sambil menunggu, lihat menunya atau mampir langsung ke kedai."
              action={
                <Link to="/menu" className="btn-sand">
                  Lihat menu
                </Link>
              }
            />
          ) : (
            <GalleryGrid photos={photos} onOpen={openPhoto} />
          )}
        </div>
      </div>

      <AnimatePresence>
        {openIndex !== null && photos[openIndex] && (
          <Lightbox photos={photos} index={openIndex} onClose={closePhoto} onIndexChange={setOpenIndex} />
        )}
      </AnimatePresence>
    </>
  );
}
