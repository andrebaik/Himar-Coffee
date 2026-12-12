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
