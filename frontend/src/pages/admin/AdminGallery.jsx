import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Eye, EyeOff, ImagePlus, Info, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { normalizeError } from '../../api/client.js';
import {
  GALLERY_CATEGORIES,
  createGalleryPhoto,
  deleteGalleryPhoto,
  galleryCategoryLabel,
  getAdminGallery,
  reorderGallery,
  updateGalleryPhoto,
  uploadGalleryImage,
} from '../../api/gallery.js';
import AdminLayout from '../../features/admin/AdminLayout.jsx';
import AdminDialog from '../../features/admin/AdminDialog.jsx';
import ErrorMessage from '../../components/ErrorMessage.jsx';

const MAX_BYTES = 2 * 1024 * 1024;
const ACCEPT = ['image/jpeg', 'image/png', 'image/webp'];
const CAPTION_MAX = 120;

function CaptionField({ photo, onSave }) {
  const [value, setValue] = useState(photo.caption || '');
  useEffect(() => setValue(photo.caption || ''), [photo.caption]);

  const commit = () => {
    const next = value.trim();
    if (next === (photo.caption || '')) return;
    onSave(next);
  };

  return (
    <div>
      <label htmlFor={`caption-${photo.id}`} className="sr-only">
        Keterangan foto
      </label>
      <input
        id={`caption-${photo.id}`}
        type="text"
        value={value}
        maxLength={CAPTION_MAX}
        placeholder="Tambah keterangan (opsional)"
        onChange={(e) => setValue(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur();
          if (e.key === 'Escape') setValue(photo.caption || '');
        }}
        className="adm-input"
      />
      <p className="mt-1 text-right text-xs tabular-nums text-husk">
        {value.length}/{CAPTION_MAX}
      </p>
    </div>
  );
}

export default function AdminGallery() {
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notReady, setNotReady] = useState(null);
  const [uploadCategory, setUploadCategory] = useState('kedai');
  const [upload, setUpload] = useState(null); // { done, total, failures: [{name, reason}] }
  const [deleting, setDeleting] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const fileRef = useRef(null);

  const handleError = (err, fallback) => {
    const e = normalizeError(err);
    if (e.code === 'GALLERY_NOT_READY') {
      setNotReady(e.message);
      return;
    }
    toast.error(e.message || fallback);
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setPhotos(await getAdminGallery());
      setNotReady(null);
    } catch (err) {
      const e = normalizeError(err);
      if (e.code === 'GALLERY_NOT_READY') setNotReady(e.message);
      else setError(e.message || 'Gagal memuat galeri');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = 'Galeri | Himar';
    load();
  }, [load]);

  const handleFiles = async (fileList) => {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;
    const failures = [];
    let done = 0;
    setUpload({ done, total: files.length, failures });

    for (const file of files) {
      try {
        if (!ACCEPT.includes(file.type)) throw new Error('Tipe file harus JPEG, PNG, atau WebP');
        if (file.size > MAX_BYTES) throw new Error('Ukuran file maksimal 2 MB');
        const url = await uploadGalleryImage(file);
        const photo = await createGalleryPhoto({ image_url: url, category: uploadCategory });
        setPhotos((prev) => [...prev, photo]);
        done += 1;
      } catch (err) {
        const e = err.response ? normalizeError(err) : { message: err.message };
        if (e.code === 'GALLERY_NOT_READY') {
          setNotReady(e.message);
          setUpload(null);
          break;
        }
        failures.push({ name: file.name, reason: e.message || 'Gagal mengunggah' });
      }
      setUpload({ done, total: files.length, failures: [...failures] });
    }

    if (done > 0) toast.success(`${done} foto ditambahkan ke galeri`);
    if (fileRef.current) fileRef.current.value = '';
  };

  const patchPhoto = async (photo, changes, message) => {
    const before = photos;
    setPhotos((prev) => prev.map((p) => (p.id === photo.id ? { ...p, ...changes } : p)));
    try {
      const saved = await updateGalleryPhoto(photo.id, changes);
      setPhotos((prev) => prev.map((p) => (p.id === saved.id ? saved : p)));
      if (message) toast.success(message);
    } catch (err) {
      setPhotos(before);
      handleError(err, 'Gagal menyimpan perubahan');
    }
  };

  const move = async (index, step) => {
    const target = index + step;
    if (target < 0 || target >= photos.length) return;
    const before = photos;
    const next = [...photos];
    [next[index], next[target]] = [next[target], next[index]];
    setPhotos(next);
    try {
      setPhotos(await reorderGallery(next.map((p) => p.id)));
    } catch (err) {
      setPhotos(before);
      handleError(err, 'Gagal menyimpan urutan');
    }
  };

  const confirmDelete = async () => {
    if (!deleting || isDeleting) return;
    setIsDeleting(true);
    try {
      await deleteGalleryPhoto(deleting.id);
      setPhotos((prev) => prev.filter((p) => p.id !== deleting.id));
      toast.success('Foto dihapus dari galeri');
      setDeleting(null);
    } catch (err) {
      handleError(err, 'Gagal menghapus foto');
    } finally {
      setIsDeleting(false);
    }
  };

  const hiddenCount = photos.filter((p) => !p.is_visible).length;
  const uploading = upload && upload.done + upload.failures.length < upload.total;

  return (
    <AdminLayout
      title="Galeri"
      meta={
        !loading &&
        !error &&
        !notReady && (
          <>
            <span className="tabular-nums">{photos.length} foto</span>
            {hiddenCount > 0 && <span className="tabular-nums">{hiddenCount} disembunyikan</span>}
          </>
        )
      }
    >
      {notReady ? (
        <div className="adm-panel flex items-start gap-3 p-5" role="status">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-husk" aria-hidden="true" />
          <div>
            <p className="font-semibold text-foam">Galeri belum siap dipakai</p>
            <p className="mt-1 text-sm leading-6 text-husk">{notReady}</p>
            <p className="mt-1 text-sm leading-6 text-husk">
              File migrasi: <code className="text-foam">docs/migrations/2026-12-17-galeri.sql</code>
            </p>
            <button type="button" onClick={load} className="adm-btn mt-4">
              Cek lagi
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <section className="adm-panel p-4 sm:p-5" aria-labelledby="gallery-upload-title">
            <h2 id="gallery-upload-title" className="font-semibold text-foam">
              Unggah foto
            </h2>
            <p className="mt-1 text-sm text-husk">JPEG, PNG, atau WebP, maksimal 2 MB per foto. Boleh pilih beberapa sekaligus.</p>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="sm:w-48">
                <label htmlFor="gallery-upload-category" className="adm-label">
                  Kategori
                </label>
                <select
                  id="gallery-upload-category"
                  value={uploadCategory}
                  onChange={(e) => setUploadCategory(e.target.value)}
                  className="adm-select w-full"
                >
                  {GALLERY_CATEGORIES.map((c) => (
                    <option key={c.key} value={c.key}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <input
                ref={fileRef}
                id="gallery-upload-input"
                type="file"
                multiple
                accept={ACCEPT.join(',')}
                className="sr-only"
                onChange={(e) => handleFiles(e.target.files)}
                disabled={uploading}
              />
              <label
                htmlFor="gallery-upload-input"
                className={`adm-btn-primary cursor-pointer ${uploading ? 'pointer-events-none opacity-60' : ''}`}
              >
                <ImagePlus className="h-4 w-4" aria-hidden="true" />
                {uploading ? 'Mengunggah...' : 'Pilih foto'}
              </label>
            </div>
            {upload && (
              <div className="mt-3 text-sm" aria-live="polite">
                <p className="tabular-nums text-husk">
                  {upload.done}/{upload.total} terunggah
                </p>
                {upload.failures.length > 0 && (
                  <ul className="mt-1 space-y-0.5 text-[var(--adm-danger,#b42318)]">
                    {upload.failures.map((f) => (
                      <li key={f.name}>
                        {f.name}: {f.reason}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </section>

          {error && !loading ? (
            <ErrorMessage tone="night" message={error} onRetry={load} />
          ) : loading ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-busy="true">
              <span className="sr-only">Memuat galeri...</span>
              {[1, 2, 3].map((i) => (
                <div key={i} className="skeleton-night h-72 rounded-lg" />
              ))}
            </div>
          ) : photos.length === 0 ? (
            <div className="border-y border-line py-14 text-center">
              <p className="font-semibold text-foam">Belum ada foto</p>
              <p className="mt-1 text-sm text-husk">Foto yang diunggah langsung tampil di halaman galeri pelanggan.</p>
            </div>
          ) : (
            <ol className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {photos.map((photo, index) => (
                <li key={photo.id} className="adm-panel overflow-hidden">
                  <div className="relative aspect-4/3 bg-roast">
                    <img
                      src={photo.image_url}
                      alt={photo.caption || `Foto ${galleryCategoryLabel(photo.category).toLowerCase()}`}
                      loading="lazy"
                      className={`h-full w-full object-cover ${photo.is_visible ? '' : 'opacity-40'}`}
                    />
                    <span className="absolute left-2 top-2 rounded-md bg-roast-deep/80 px-2 py-0.5 text-xs tabular-nums text-foam">
                      #{index + 1}
                    </span>
                    {!photo.is_visible && (
                      <span className="adm-badge adm-badge-muted absolute right-2 top-2">Disembunyikan</span>
                    )}
                  </div>
                  <div className="space-y-3 p-3">
                    <CaptionField
                      photo={photo}
                      onSave={(caption) => patchPhoto(photo, { caption }, 'Keterangan disimpan')}
                    />
                    <div className="flex flex-wrap items-center gap-1">
                      <label htmlFor={`category-${photo.id}`} className="sr-only">
                        Kategori foto
                      </label>
                      <select
                        id={`category-${photo.id}`}
                        value={photo.category}
                        onChange={(e) => patchPhoto(photo, { category: e.target.value }, 'Kategori diubah')}
                        className="adm-select mr-auto"
                      >
                        {GALLERY_CATEGORIES.map((c) => (
                          <option key={c.key} value={c.key}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => move(index, -1)}
                        disabled={index === 0}
                        className="adm-icon-btn disabled:opacity-30"
                        aria-label={`Naikkan foto #${index + 1}`}
                      >
                        <ArrowUp className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => move(index, 1)}
                        disabled={index === photos.length - 1}
                        className="adm-icon-btn disabled:opacity-30"
                        aria-label={`Turunkan foto #${index + 1}`}
                      >
                        <ArrowDown className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          patchPhoto(
                            photo,
                            { is_visible: !photo.is_visible },
                            photo.is_visible ? 'Foto disembunyikan' : 'Foto ditampilkan'
                          )
                        }
                        className="adm-icon-btn"
                        aria-label={photo.is_visible ? `Sembunyikan foto #${index + 1}` : `Tampilkan foto #${index + 1}`}
                        aria-pressed={!photo.is_visible}
                      >
                        {photo.is_visible ? <Eye className="h-4 w-4" aria-hidden="true" /> : <EyeOff className="h-4 w-4" aria-hidden="true" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleting(photo)}
                        className="adm-icon-btn text-husk hover:text-[var(--adm-danger,#b42318)]"
                        aria-label={`Hapus foto #${index + 1}`}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>
      )}

      <AdminDialog
        open={Boolean(deleting)}
        onClose={() => !isDeleting && setDeleting(null)}
        title="Hapus foto ini?"
        description="Foto hilang dari galeri dan file-nya ikut dihapus. Ini tidak bisa dibatalkan."
        confirmLabel="Hapus foto"
        onConfirm={confirmDelete}
        busy={isDeleting}
      />
    </AdminLayout>
  );
}
