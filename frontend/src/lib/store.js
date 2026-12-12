// Data kedai Himar Coffee. Ubah di sini, semua halaman ikut.
export const STORE = {
  street: 'Jl. Ahmad Yani No. 202',
  area: 'Kota Wetan, Kec. Garut Kota',
  region: 'Kabupaten Garut, Jawa Barat 44111',
  shortArea: 'Garut Kota',
};

export const STORE_ADDRESS_FULL = `${STORE.street}, ${STORE.area}, ${STORE.region}`;

const mapsQuery = encodeURIComponent(`Himar Coffee, ${STORE.street}, Garut`);
export const MAPS_URL = `https://www.google.com/maps/search/?api=1&query=${mapsQuery}`;
export const MAPS_EMBED_URL = `https://www.google.com/maps?q=${mapsQuery}&output=embed`;
export const WHATSAPP_URL = 'https://wa.me/62895620019593';
