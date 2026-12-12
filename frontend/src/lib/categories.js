// Urutan tampil kategori: minuman dulu (Signature paling depan), makanan, lalu tambahan.
export const CATEGORY_ORDER = [
  'Signature Coffee',
  'Coffee Based',
  'Milky Based',
  'Tea Based',
  'Mixed Drink',
  'Mocktail Coffee',
  'Main Course',
  'Appetizer',
  'Light Bites',
  'Sweet Bites',
  'Additional',
];

export function sortCategories(list) {
  const rank = (c) => {
    const i = CATEGORY_ORDER.indexOf(c);
    return i === -1 ? CATEGORY_ORDER.length : i;
  };
  return [...list].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
}

// Nama pendek untuk tab dan chip; nilai filter tetap nama kategori asli.
export const CATEGORY_SHORT = {
  'Signature Coffee': 'Signature',
  'Coffee Based': 'Kopi',
  'Milky Based': 'Susu',
  'Tea Based': 'Teh',
  'Mixed Drink': 'Mix',
  'Mocktail Coffee': 'Mocktail',
  'Main Course': 'Makan berat',
  Appetizer: 'Pembuka',
  'Light Bites': 'Camilan',
  'Sweet Bites': 'Manis',
  Additional: 'Tambahan',
};
