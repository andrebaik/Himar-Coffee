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
