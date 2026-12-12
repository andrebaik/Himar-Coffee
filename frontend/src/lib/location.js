// Titik resmi HIMAR COFFEE Garut di Google Maps:
// Jl. Ahmad Yani No.202, Kota Wetan, Kec. Garut Kota, Kabupaten Garut, Jawa Barat 44111
export const STORE_MAPS_URL = 'https://maps.app.goo.gl/nKCMjvqhekceR7CJ7';
export const STORE_MAPS_EMBED_URL = 'https://www.google.com/maps?cid=17572199727342307702&output=embed';

// Event di kedai memakai titik resmi; lokasi lain dicari berdasarkan namanya.
export const getEventMapsUrl = (location) =>
  !location || /himar/i.test(location)
    ? STORE_MAPS_URL
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`;

export const STORE_COORDS = { lat: -7.2160476, lng: 107.9118148 };

export const toMapsUrl = ({ lat, lng }) =>
  `https://www.google.com/maps?q=${lat.toFixed(6)},${lng.toFixed(6)}`;

// Ambil koordinat dari link Google Maps lengkap. Link pendek (maps.app.goo.gl) tidak memuat koordinat.
export const parseMapsUrl = (url) => {
  let text = url || '';
  try {
    text = decodeURIComponent(text);
  } catch {
    // pakai teks asli bila encoding tidak valid
  }
  const number = '(-?\\d{1,3}(?:\\.\\d+)?)';
  const match =
    text.match(new RegExp(`!3d${number}!4d${number}`)) ||
    text.match(new RegExp(`[?&](?:q|query|ll)=${number},\\s*${number}`)) ||
    text.match(new RegExp(`@${number},${number}`));
  if (!match) return null;
  const lat = Number(match[1]);
  const lng = Number(match[2]);
  return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null;
};
