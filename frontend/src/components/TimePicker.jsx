import { useRef, useState, useEffect } from 'react';
import { Clock } from 'lucide-react';

const pad = (n) => String(n).padStart(2, '0');

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const BASE_MINUTES = Array.from({ length: 12 }, (_, i) => i * 5);

/**
 * Pemilih jam tanpa mengetik manual.
 * Panel grid jam (00–23) dan menit (kelipatan 5) dirender inline di bawah
 * tombol, jadi aman di dalam Sheet/Drawer (tidak melayang / tidak ter-clip).
 */
export default function TimePicker({
  value = '18:00', // "HH:MM"
  onChange,        // (string) => void
  error,
  inputBase = 'adm-input mt-1.5',
  id,
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  const [hh, mm] = value.split(':').map(Number);
  const hour = Number.isFinite(hh) ? hh : 18;
  const minute = Number.isFinite(mm) ? mm : 0;

  // Kalau menit terpilih bukan kelipatan 5, tetap tampilkan di daftar.
  const minutes = BASE_MINUTES.includes(minute)
    ? BASE_MINUTES
    : [...BASE_MINUTES, minute].sort((a, b) => a - b);

  // Tutup saat klik di luar komponen.
  useEffect(() => {
    if (!open) return;
    const handler = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  const selectHour = (h) => onChange(`${pad(h)}:${pad(minute)}`);
  const selectMinute = (m) => {
    onChange(`${pad(hour)}:${pad(m)}`);
    setOpen(false);
  };

  return (
    <div ref={rootRef}>
      {/* Tombol pemicu berpenampilan input */}
      <button
        id={id}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-invalid={Boolean(error)}
        aria-expanded={open}
        aria-haspopup="dialog"
        className={`${inputBase} flex w-full items-center justify-between text-left ${
          error ? '!border-bara' : ''
        } text-foam`}
      >
        <span className="truncate">{value} WIB</span>
        <Clock className="ml-2 h-4 w-4 shrink-0 text-husk" aria-hidden="true" />
      </button>

      {/* Panel jam inline — mengalir di dalam form */}
      {open && (
        <div className="mt-2 rounded-xl border border-line-strong bg-roast p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="select-none text-sm font-semibold text-foam">
              Pilih jam (WIB)
            </span>
            <span className="rounded-md bg-roast-deep px-2 py-0.5 text-sm font-semibold text-sand">
              {value}
            </span>
          </div>

          <p className="mb-1 text-xs font-medium text-husk">Jam</p>
          <div className="grid grid-cols-6 gap-0.5">
            {HOURS.map((h) => {
              const selected = h === hour;
              return (
                <button
                  key={h}
                  type="button"
                  onClick={() => selectHour(h)}
                  aria-pressed={selected}
                  className={`
                    flex h-9 w-full items-center justify-center rounded-lg text-sm transition-colors
                    ${
                      selected
                        ? '!bg-[var(--sand)] font-semibold !text-[var(--roast)]'
                        : 'text-foam hover:bg-roast-deep'
                    }
                  `}
                >
                  {pad(h)}
                </button>
              );
            })}
          </div>

          <p className="mb-1 mt-3 text-xs font-medium text-husk">Menit</p>
          <div className="grid grid-cols-6 gap-0.5">
            {minutes.map((m) => {
              const selected = m === minute;
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => selectMinute(m)}
                  aria-pressed={selected}
                  className={`
                    flex h-9 w-full items-center justify-center rounded-lg text-sm transition-colors
                    ${
                      selected
                        ? '!bg-[var(--sand)] font-semibold !text-[var(--roast)]'
                        : 'text-foam hover:bg-roast-deep'
                    }
                  `}
                >
                  {pad(m)}
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex justify-end">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg px-3 py-1.5 text-xs font-medium text-husk transition-colors hover:bg-roast-deep hover:text-foam"
            >
              Selesai
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
