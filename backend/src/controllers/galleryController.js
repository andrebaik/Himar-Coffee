import * as galleryService from '../services/galleryService.js';
import { success } from '../utils/response.js';

const handle = (fn) => async (req, res, next) => {
  try {
    await fn(req, res);
  } catch (err) {
    next(err);
  }
};

export const getPublicGallery = handle(async (req, res) => {
  const items = await galleryService.listPublicPhotos({ category: req.query.category });
  return success(res, { items });
});

export const getAdminGallery = handle(async (req, res) => {
  const items = await galleryService.listAllPhotos();
  return success(res, { items });
});

export const createGalleryPhoto = handle(async (req, res) => {
  const photo = await galleryService.createPhoto(req.body);
  return success(res, photo, 'Foto ditambahkan ke galeri', 201);
});

export const updateGalleryPhoto = handle(async (req, res) => {
  const photo = await galleryService.updatePhoto(req.params.id, req.body);
  return success(res, photo, 'Foto diperbarui');
});

export const deleteGalleryPhoto = handle(async (req, res) => {
  await galleryService.deletePhoto(req.params.id);
  return success(res, null, 'Foto dihapus');
});

export const reorderGallery = handle(async (req, res) => {
  const items = await galleryService.reorderPhotos(req.body.ids);
  return success(res, { items }, 'Urutan disimpan');
});
