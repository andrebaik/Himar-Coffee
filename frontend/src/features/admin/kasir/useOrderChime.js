import { useCallback, useEffect, useRef, useState } from 'react';

const STORAGE_KEY = 'himar_kasir_sound';

const readEnabled = () => {
  try {
    return localStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
};

const createContext = () => {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  return Ctx ? new Ctx() : null;
};

// Bunyi lonceng pendek lewat Web Audio API (tanpa file). AudioContext baru boleh
// dibuka setelah gesture user: lewat tombol, atau klik pertama setelah reload.
export default function useOrderChime() {
  const [enabled, setEnabled] = useState(readEnabled);
  const ctxRef = useRef(null);

  const ensureContext = useCallback(() => {
    if (!ctxRef.current) ctxRef.current = createContext();
    if (ctxRef.current?.state === 'suspended') ctxRef.current.resume().catch(() => {});
    return ctxRef.current;
  }, []);

  useEffect(() => {
    if (!enabled || ctxRef.current) return undefined;
    const unlock = () => ensureContext();
    document.addEventListener('pointerdown', unlock, { once: true });
    return () => document.removeEventListener('pointerdown', unlock);
  }, [enabled, ensureContext]);

  useEffect(
    () => () => {
      ctxRef.current?.close().catch(() => {});
      ctxRef.current = null;
    },
    []
  );

  const toggle = useCallback(() => {
    setEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(STORAGE_KEY, next ? '1' : '0');
      } catch {
        // penyimpanan tidak tersedia: preferensi hanya berlaku untuk kunjungan ini
      }
      return next;
    });
    ensureContext();
  }, [ensureContext]);

  const play = useCallback(() => {
    if (!enabled) return;
    const ctx = ensureContext();
    if (!ctx || ctx.state !== 'running') return;
    const start = ctx.currentTime;
    [880, 1320].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = start + i * 0.18;
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.65);
    });
  }, [enabled, ensureContext]);

  return { enabled, toggle, play };
}
