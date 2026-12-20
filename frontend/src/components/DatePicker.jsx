import { useRef, useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, CalendarDays } from 'lucide-react';

const MONTHS = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

const DAYS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

function buildGrid(year, month) {
  const first = new Date(year, month, 1).getDay();
  const total = new Date(year, month + 1, 0).getDate();
  const prevTotal = new Date(year, month, 0).getDate();

  const cells = [];
  for (let i = first - 1; i >= 0; i--) cells.push({ day: prevTotal - i, other: true });
  for (let d = 1; d <= total; d++) cells.push({ day: d, other: false });
  const rem = 7 - (cells.length % 7 || 7);
  for (let d = 1; d <= rem; d++) cells.push({ day: d, other: true });
  return cells;
}

function sameDay(a, b) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/**
 * Pemilih tanggal tanpa popup melayang.
 * Kalender dirender inline di bawah input, jadi aman di dalam Sheet/Drawer
 * (tidak kena overflow-hidden maupun pointer-events: none dari Radix Dialog).
 */
export default function DatePicker({
  value,       // Date | null
  onChange,    // (Date) => void
  error,
  inputBase = 'adm-input mt-1.5',
}) {
  const [open, setOpen] = useState(false);
  const now = new Date();
  const [viewYear, setViewYear] = useState(value?.getFullYear() ?? now.getFullYear());
  const [viewMonth, setViewMonth] = useState(value?.getMonth() ?? now.getMonth());
  const rootRef = useRef(null);

  // Buka kalender: sinkronkan bulan yang ditampilkan dengan nilai terpilih.
  const openCalendar = () => {
    if (value) {
      setViewYear(value.getFullYear());
      setViewMonth(value.getMonth());
    }
    setOpen(true);
  };

  // Tutup saat klik di luar komponen.
  useEffect(() => {
    if (!open) return;
    const handler = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  const grid = buildGrid(viewYear, viewMonth);

  const prevMonth = () => {
    if (viewMonth === 0) { setViewMonth(11); setViewYear((y) => y - 1); }
    else setViewMonth((m) => m - 1);
  };
  const nextMonth = () => {
    if (viewMonth === 11) { setViewMonth(0); setViewYear((y) => y + 1); }
    else setViewMonth((m) => m + 1);
  };

  const handleSelect = (day, other) => {
    let y = viewYear;
    let m = viewMonth;
    if (other) {
      if (day > 15) { m -= 1; if (m < 0) { m = 11; y -= 1; } }
      else { m += 1; if (m > 11) { m = 0; y += 1; } }
    }
    const picked = value ? new Date(value) : new Date();
    picked.setFullYear(y, m, day);
    onChange(picked);
    setOpen(false);
  };

  const display = value
    ? `${value.getDate()} ${MONTHS[value.getMonth()]} ${value.getFullYear()}`
    : '';

  return (
    <div ref={rootRef}>
      {/* Tombol pemicu berpenampilan input */}
      <button
        type="button"
        onClick={() => (open ? setOpen(false) : openCalendar())}
        aria-invalid={Boolean(error)}
        aria-expanded={open}
        className={`${inputBase} flex w-full items-center justify-between text-left ${
          error ? '!border-bara' : ''
        } ${display ? 'text-foam' : 'text-husk'}`}
      >
        <span className="truncate">{display || 'Pilih tanggal'}</span>
        <CalendarDays className="ml-2 h-4 w-4 shrink-0 text-husk" aria-hidden="true" />
      </button>

      {/* Kalender inline — mengalir di dalam form, bukan melayang */}
      {open && (
        <div className="mt-2 rounded-xl border border-line-strong bg-roast p-3">
          <div className="mb-3 flex items-center justify-between">
            <button
              type="button"
              onClick={prevMonth}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-husk transition-colors hover:bg-roast-deep hover:text-foam"
              aria-label="Bulan sebelumnya"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="select-none text-sm font-semibold text-foam">
              {MONTHS[viewMonth]} {viewYear}
            </span>
            <button
              type="button"
              onClick={nextMonth}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-husk transition-colors hover:bg-roast-deep hover:text-foam"
              aria-label="Bulan berikutnya"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mb-1 grid grid-cols-7 text-center text-xs font-medium text-husk">
            {DAYS.map((d) => (
              <div key={d} className="py-1">{d}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-0.5">
            {grid.map((cell, i) => {
              const isSelected =
                !cell.other && value && sameDay(value, new Date(viewYear, viewMonth, cell.day));
              const isToday =
                !cell.other && sameDay(new Date(), new Date(viewYear, viewMonth, cell.day));
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => handleSelect(cell.day, cell.other)}
                  className={`
                    flex h-9 w-full items-center justify-center rounded-lg text-sm transition-colors
                    ${cell.other ? 'text-husk/40' : 'text-foam hover:bg-roast-deep'}
                    ${isSelected ? '!bg-[var(--sand)] !text-[var(--roast)] font-semibold' : ''}
                    ${isToday && !isSelected ? 'ring-1 ring-inset ring-line-strong' : ''}
                  `}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
