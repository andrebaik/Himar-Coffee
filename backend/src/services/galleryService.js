import { supabaseAdmin } from '../config/supabase.js';
import { AppError } from '../utils/AppError.js';
import { deleteImage } from './uploadService.js';

export const GALLERY_NOT_READY_MESSAGE = 'Tabel galeri belum dibuat. Jalankan migrasi galeri dulu.';

const TABLE = 'gallery_photos';
const COLUMNS = 'id, image_url, caption, category, sort_order, is_visible, created_at, updated_at';

const isMissingTableError = (error) =>
  error && (error.code === '42P01' || error.code === 'PGRST205');

// Galat Supabase → AppError. Tabel hilang = 503 supaya admin tahu migrasi belum jalan.
const fail = (error, message) => {
  if (isMissingTableError(error)) throw new AppError('GALLERY_NOT_READY', 503, GALLERY_NOT_READY_MESSAGE);
  throw new AppError('INTERNAL_ERROR', 500, message);
};

const isGalleryFile = (url) => typeof url === 'string' && url.includes('/menu-images/gallery/');

const normalizeCaption = (caption) => {
  if (caption === undefined) return undefined;
  const text = typeof caption === 'string' ? caption.trim() : '';
  return text === '' ? null : text;
};

const orderedQuery = (query) =>
  query.order('sort_order', { ascending: true }).order('created_at', { ascending: false });

export const listPublicPhotos = async ({ category } = {}) => {
  let query = supabaseAdmin.from(TABLE).select(COLUMNS).eq('is_visible', true);
  if (category) query = query.eq('category', category);
  const { data, error } = await orderedQuery(query);
  if (error) {
    // Halaman publik tetap tampil (kosong) sebelum migrasi dijalankan.
    if (isMissingTableError(error)) return [];
    fail(error, 'Gagal memuat galeri');
  }
  return data || [];
};

export const listAllPhotos = async () => {
  const { data, error } = await orderedQuery(supabaseAdmin.from(TABLE).select(COLUMNS));
  if (error) fail(error, 'Gagal memuat galeri');
  return data || [];
};

const nextSortOrder = async () => {
  const { data, error } = await supabaseAdmin
    .from(TABLE)
    .select('sort_order')
    .order('sort_order', { ascending: false })
    .limit(1);
  if (error) fail(error, 'Gagal menyimpan foto');
  return data && data.length ? data[0].sort_order + 1 : 0;
};

export const createPhoto = async ({ image_url, caption, category = 'kedai' }) => {
  const sort_order = await nextSortOrder();
  const { data, error } = await supabaseAdmin
    .from(TABLE)
    .insert({ image_url, caption: normalizeCaption(caption) ?? null, category, sort_order })
    .select(COLUMNS)
    .single();
  if (error) fail(error, 'Gagal menyimpan foto');
  return data;
};

export const updatePhoto = async (id, patch) => {
  const changes = { updated_at: new Date().toISOString() };
  if (patch.caption !== undefined) changes.caption = normalizeCaption(patch.caption);
  if (patch.category !== undefined) changes.category = patch.category;
  if (patch.is_visible !== undefined) changes.is_visible = patch.is_visible;

  const { data, error } = await supabaseAdmin
    .from(TABLE)
    .update(changes)
    .eq('id', id)
    .select(COLUMNS)
    .maybeSingle();
  if (error) fail(error, 'Gagal memperbarui foto');
  if (!data) throw new AppError('NOT_FOUND', 404, 'Foto tidak ditemukan');
  return data;
};

export const deletePhoto = async (id) => {
  const { data: existing, error: findError } = await supabaseAdmin
    .from(TABLE)
    .select('id, image_url')
    .eq('id', id)
    .maybeSingle();
  if (findError) fail(findError, 'Gagal menghapus foto');
  if (!existing) throw new AppError('NOT_FOUND', 404, 'Foto tidak ditemukan');

  const { error } = await supabaseAdmin.from(TABLE).delete().eq('id', id);
  if (error) fail(error, 'Gagal menghapus foto');

  // Hanya file milik galeri yang ikut dihapus; URL lain (mis. foto menu) bisa dipakai bersama.
  if (isGalleryFile(existing.image_url)) await deleteImage(existing.image_url);
};

export const reorderPhotos = async (ids) => {
  const { data: rows, error } = await supabaseAdmin.from(TABLE).select('id');
  if (error) fail(error, 'Gagal menyimpan urutan');

  // Validasi semua id dulu supaya urutan tidak berubah sebagian.
  const known = new Set((rows || []).map((r) => r.id));
  if (ids.length !== known.size || ids.some((id) => !known.has(id))) {
    throw new AppError('VALIDATION_ERROR', 400, 'Daftar urutan harus memuat semua foto galeri tepat satu kali');
  }

  const now = new Date().toISOString();
  const results = await Promise.all(
    ids.map((id, index) =>
      supabaseAdmin.from(TABLE).update({ sort_order: index, updated_at: now }).eq('id', id)
    )
  );
  const failed = results.find((r) => r.error);
  if (failed) fail(failed.error, 'Gagal menyimpan urutan');

  return listAllPhotos();
};
