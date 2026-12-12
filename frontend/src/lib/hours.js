// Jam buka Himar: setiap hari 10.00–22.00 WIB.
export const OPEN_HOUR = 10;
export const CLOSE_HOUR = 22;
export const HOURS_LABEL = 'Setiap hari, 10.00–22.00 WIB';

export function getWibOpenStatus(date = new Date()) {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Jakarta',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(date);
    const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? 12);
    const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? 0);
    const total = hour * 60 + minute;
    const isOpen = total >= OPEN_HOUR * 60 && total < CLOSE_HOUR * 60;
    return {
      isOpen,
      short: isOpen ? 'Buka' : 'Tutup',
      label: isOpen ? 'Buka sampai 22.00' : 'Tutup, buka lagi 10.00',
    };
  } catch {
    return { isOpen: true, short: 'Buka', label: HOURS_LABEL };
  }
}
