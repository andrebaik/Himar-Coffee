import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { useCart } from '../features/cart/CartContext.jsx';

// Lama tutup ikon terangkat sebelum panel keranjang muncul.
const LID_DELAY_MS = 260;

/**
 * Tombol keranjang: tutup ikon terangkat dulu, lalu panel keranjang dibuka.
 * Tutup tetap terbuka selama panel terbuka dan menutup lagi saat panel ditutup.
 * Dengan reduced motion panel langsung dibuka.
 */
export default function useBasketOpen() {
  const { isOpen, setIsOpen } = useCart();
  const reduceMotion = useReducedMotion();
  const [opening, setOpening] = useState(false);
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  useEffect(() => {
    if (isOpen) setOpening(false);
  }, [isOpen]);

  function openCart() {
    if (isOpen || opening) return;
    if (reduceMotion) {
      setIsOpen(true);
      return;
    }
    setOpening(true);
    timer.current = setTimeout(() => setIsOpen(true), LID_DELAY_MS);
  }

  return { lidOpen: opening || isOpen, openCart };
}
