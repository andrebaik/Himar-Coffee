// Jam buka kedai (WIB), dipakai status buka di navbar
export const OPEN_HOUR = 10;
export const CLOSE_HOUR = 22;

const formatHour = (hour) => `${String(hour).padStart(2, '0')}.00`;

// Dihitung dari UTC+7, jadi tetap benar walau zona waktu perangkat pengunjung berbeda
export const getStoreStatus = (now = Date.now()) => {
  const hourWib = (now / 3_600_000 + 7) % 24;
  const isOpen = hourWib >= OPEN_HOUR && hourWib < CLOSE_HOUR;
  return isOpen
    ? { isOpen, title: 'Buka sekarang', note: `Sampai ${formatHour(CLOSE_HOUR)}` }
    : { isOpen, title: 'Sedang tutup', note: `Buka lagi ${formatHour(OPEN_HOUR)}` };
};
