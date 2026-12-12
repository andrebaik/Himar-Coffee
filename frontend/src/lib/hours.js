// Jam buka Himar (WIB), sama dengan jam layanan online.
// Senin–Kamis 07.00–22.00, Jumat–Minggu 07.00–23.00.
// Indeks hari mengikuti Date#getDay: 0 = Minggu … 6 = Sabtu.
export const SCHEDULE = [
  { open: 7, close: 23 }, // Minggu
  { open: 7, close: 22 }, // Senin
  { open: 7, close: 22 }, // Selasa
  { open: 7, close: 22 }, // Rabu
  { open: 7, close: 22 }, // Kamis
  { open: 7, close: 23 }, // Jumat
  { open: 7, close: 23 }, // Sabtu
];

export const HOURS_LINES = [
  { days: 'Senin–Kamis', time: '07.00–22.00' },
  { days: 'Jumat–Minggu', time: '07.00–23.00' },
];

export const HOURS_LABEL = 'Sen–Kam 07.00–22.00, Jum–Min 07.00–23.00 WIB';

const WEEKDAYS = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
const pad = (h) => `${String(h).padStart(2, '0')}.00`;

export function getWibOpenStatus(date = new Date()) {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Jakarta',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(date);
    const get = (type) => parts.find((p) => p.type === type)?.value;
    const day = WEEKDAYS[get('weekday')] ?? 1;
    const minutes = (Number(get('hour')) % 24) * 60 + Number(get('minute'));
    const today = SCHEDULE[day];

    if (minutes >= today.open * 60 && minutes < today.close * 60) {
      return { isOpen: true, short: 'Buka', label: `Buka sampai ${pad(today.close)}` };
    }
    if (minutes < today.open * 60) {
      return { isOpen: false, short: 'Tutup', label: `Tutup, buka ${pad(today.open)}` };
    }
    const tomorrow = SCHEDULE[(day + 1) % 7];
    return { isOpen: false, short: 'Tutup', label: `Tutup, buka besok ${pad(tomorrow.open)}` };
  } catch {
    return { isOpen: true, short: 'Buka', label: HOURS_LABEL };
  }
}
