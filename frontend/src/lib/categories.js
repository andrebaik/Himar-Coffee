// Urutan tampil kategori: signature, minuman, makanan, pencuci mulut, lalu tambahan.
const CATEGORY_ORDER = [
  'Signature Coffee',
  'Coffee Based',
  'Mocktail Coffee',
  'Milky Based',
  'Tea Based',
  'Mixed Drink',
  'Appetizer',
  'Light Bites',
  'Main Course',
  'Sweet Bites',
];
const LAST_CATEGORY = 'Additional';

// Kategori baru dari admin tampil setelah daftar di atas, tetapi sebelum Additional.
const rank = (category) => {
  if (category === LAST_CATEGORY) return CATEGORY_ORDER.length + 1;
  const index = CATEGORY_ORDER.indexOf(category);
  return index === -1 ? CATEGORY_ORDER.length : index;
};

export const compareCategories = (a, b) => rank(a) - rank(b) || a.localeCompare(b, 'id');
