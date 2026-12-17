import client from './client.js';

export const GALLERY_CATEGORIES = [
  { key: 'kedai', label: 'Kedai' },
  { key: 'menu', label: 'Menu' },
  { key: 'event', label: 'Event' },
];

export const galleryCategoryLabel = (key) =>
  GALLERY_CATEGORIES.find((c) => c.key === key)?.label || key;

// Publik: hanya foto yang ditampilkan.
export async function getGallery(category) {
  const res = await client.get('/gallery', { params: category ? { category } : {} });
  return res.data.data.items;
}

export async function getAdminGallery() {
  const res = await client.get('/admin/gallery');
  return res.data.data.items;
}

export async function createGalleryPhoto(payload) {
  const res = await client.post('/admin/gallery', payload);
  return res.data.data;
}

export async function updateGalleryPhoto(id, payload) {
  const res = await client.put(`/admin/gallery/${encodeURIComponent(id)}`, payload);
  return res.data.data;
}

export async function deleteGalleryPhoto(id) {
  await client.delete(`/admin/gallery/${encodeURIComponent(id)}`);
}

export async function reorderGallery(ids) {
  const res = await client.put('/admin/gallery/order', { ids });
  return res.data.data.items;
}

export async function uploadGalleryImage(file) {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('folder', 'gallery');
  const res = await client.post('/admin/uploads', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data.data.url;
}
