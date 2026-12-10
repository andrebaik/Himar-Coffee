export const formatRupiah = (n) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(n);

export const formatTanggal = (iso) =>
  new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'full',
    timeStyle: 'short',
    timeZone: 'Asia/Jakarta',
  }).format(new Date(iso));

export const formatDozenQty = (qty) => {
  const n = Number(qty) || 0;
  if (n >= 12 && n % 12 === 0) {
    return `${n / 12} lusin (${n} item)`;
  }
  return `${n} item`;
};

export const formatDozenHint = (qty) => {
  const n = Number(qty);
  if (!Number.isInteger(n) || n < 1) return 'Minimal 1 item (1 lusin = 12 item)';
  const dozens = Math.floor(n / 12);
  const rem = n % 12;
  if (dozens > 0 && rem === 0) return `= ${dozens} lusin (1 lusin = 12 item)`;
  if (dozens > 0) return `= ${dozens} lusin + ${rem} item`;
  return `Kurang dari 1 lusin (1 lusin = 12 item)`;
};
