import { useEffect, useRef } from 'react';

// Jarak seret minimum sebelum dianggap menggeser, bukan mengklik kartu
const DRAG_THRESHOLD_PX = 6;

/**
 * Deretan yang bisa digeser ke samping juga bisa diseret pakai mouse.
 * Sentuhan jari di HP tidak diubah: browser sudah menanganinya sendiri.
 * Setelah menyeret, klik yang ikut terpicu dibatalkan supaya kartu tidak terbuka.
 */
export function useDragScroll() {
  const ref = useRef(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return undefined;

    let startX = 0;
    let startScroll = 0;
    let isPointerDown = false;
    let hasDragged = false;

    const onPointerDown = (event) => {
      if (event.pointerType !== 'mouse' || event.button !== 0) return;
      isPointerDown = true;
      hasDragged = false;
      startX = event.clientX;
      startScroll = element.scrollLeft;
    };

    const onPointerMove = (event) => {
      if (!isPointerDown) return;
      const distance = event.clientX - startX;
      if (!hasDragged && Math.abs(distance) < DRAG_THRESHOLD_PX) return;
      if (!hasDragged) {
        hasDragged = true;
        element.classList.add('is-dragging');
      }
      element.scrollLeft = startScroll - distance;
    };

    const stopDrag = () => {
      if (!isPointerDown) return;
      isPointerDown = false;
      element.classList.remove('is-dragging');
    };

    const onClickCapture = (event) => {
      if (!hasDragged) return;
      event.preventDefault();
      event.stopPropagation();
      hasDragged = false;
    };

    // Seret gambar bawaan browser mengganggu geseran
    const onDragStart = (event) => event.preventDefault();

    element.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', stopDrag);
    window.addEventListener('pointercancel', stopDrag);
    element.addEventListener('click', onClickCapture, true);
    element.addEventListener('dragstart', onDragStart);

    return () => {
      element.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', stopDrag);
      window.removeEventListener('pointercancel', stopDrag);
      element.removeEventListener('click', onClickCapture, true);
      element.removeEventListener('dragstart', onDragStart);
    };
  }, []);

  return ref;
}
