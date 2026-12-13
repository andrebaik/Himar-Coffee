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
// dibuka setelah gesture user, dan browser bisa menidurkannya lagi (layar tablet terkunci,
// tab di latar). Selama bunyi aktif, setiap sentuhan atau tombol yang ditekan membangunkannya.
export default function useOrderChime() {
  const [enabled, setEnabled] = useState(readEnabled);
  const [ctxState, setCtxState] = useState('none');
  const ctxRef = useRef(null);
  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;

  const ensureContext = useCallback(() => {
    if (!ctxRef.current) {
      try {
        const ctx = createContext();
        if (ctx) {
          ctx.onstatechange = () => setCtxState(ctx.state);
          ctxRef.current = ctx;
          setCtxState(ctx.state);
        }
      } catch {
        ctxRef.current = null;
      }
    }
    const ctx = ctxRef.current;
    if (ctx && ctx.state !== 'running') {
      Promise.resolve(ctx.resume())
        .then(() => setCtxState(ctx.state))
        .catch(() => {});
    }
    return ctx;
  }, []);

  useEffect(() => {
    if (!enabled) return undefined;
    // Tombol bunyi mengurus dirinya sendiri lewat toggle(); kalau ikut membangunkan di sini,
    // klik berikutnya melihat bunyi "sudah jalan" lalu mematikannya.
    const unlock = (e) => {
      if (e.target instanceof Element && e.target.closest('[data-chime-toggle]')) return;
      ensureContext();
    };
    document.addEventListener('pointerdown', unlock);
    document.addEventListener('keydown', unlock);
    return () => {
      document.removeEventListener('pointerdown', unlock);
      document.removeEventListener('keydown', unlock);
    };
  }, [enabled, ensureContext]);

  useEffect(
    () => () => {
      const ctx = ctxRef.current;
      if (ctx) ctx.onstatechange = null;
      ctx?.close().catch(() => {});
      ctxRef.current = null;
    },
    []
  );

  const blocked = enabled && ctxState !== 'running';

  const toggle = useCallback(() => {
    // Bunyi sudah aktif tapi tertidur: ketukan ini membangunkannya, bukan mematikan.
    if (enabledRef.current && ctxRef.current?.state !== 'running') {
      ensureContext();
      return;
    }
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

  const play = useCallback(async () => {
    if (!enabled) return;
    try {
      const ctx = ensureContext();
      if (!ctx) return;
      if (ctx.state !== 'running') {
        await ctx.resume();
        setCtxState(ctx.state);
      }
      if (ctx.state !== 'running') return;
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
    } catch {
      // bunyi gagal tidak boleh mengganggu papan kasir
    }
  }, [enabled, ensureContext]);

  return { enabled, blocked, toggle, play };
}
