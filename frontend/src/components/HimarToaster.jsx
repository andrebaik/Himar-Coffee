import React, { useLayoutEffect, useState } from 'react';
import { Toaster, useToasterStore } from 'react-hot-toast';
import { findOrderButton } from '../lib/flyToCart.js';

const MOBILE_QUERY = '(max-width: 767px)';
const GAP_BELOW_BUTTON = 10;
const MOBILE_EDGE = 12;


// Notifikasi diletakkan tepat di bawah tombol Pesanan, rata kanan dengan tombolnya.
// Posisi dihitung ulang saat menggulir atau mengubah ukuran layar karena tinggi header berubah.
const measurePosition = () => {
  const button = findOrderButton();
  if (!button) return { top: 16, right: 16 };

  const rect = button.getBoundingClientRect();
  const isMobile = window.matchMedia(MOBILE_QUERY).matches;
  return {
    top: Math.max(rect.bottom, 0) + GAP_BELOW_BUTTON,
    right: isMobile ? MOBILE_EDGE : Math.max(window.innerWidth - rect.right, 16),
  };
};

export default function HimarToaster() {
  const [position, setPosition] = useState({ top: 16, right: 16 });
  const { toasts } = useToasterStore();
  const visibleCount = toasts.filter((item) => item.visible).length;

  // useLayoutEffect: posisi sudah benar sebelum notifikasi pertama tergambar
  useLayoutEffect(() => {
    // Hanya perlu mengukur selama ada notifikasi yang tampil
    if (visibleCount === 0) return undefined;

    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const next = measurePosition();
        setPosition((prev) => (prev.top === next.top && prev.right === next.right ? prev : next));
      });
    };

    const next = measurePosition();
    setPosition((prev) => (prev.top === next.top && prev.right === next.right ? prev : next));
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [visibleCount]);

  return (
    <Toaster
      position="top-right"
      containerClassName="craft-ui-layer"
      containerStyle={{ top: position.top, right: position.right, left: MOBILE_EDGE }}
      gutter={8}
      toastOptions={{
        duration: 4000,
        style: {
          background: '#f1e8da',
          color: '#281a13',
          borderRadius: '8px',
          border: 'none',
          boxShadow: '0 10px 30px rgba(40, 26, 19, 0.18)',
          fontSize: '13px',
          padding: '10px 14px',
          maxWidth: '340px',
        },
        success: {
          iconTheme: { primary: '#281a13', secondary: '#c7a17a' },
        },
        error: {
          iconTheme: { primary: '#D22226', secondary: '#FFFFFF' },
        },
      }}
    />
  );
}
