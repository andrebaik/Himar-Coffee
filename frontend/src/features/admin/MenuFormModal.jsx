import React, { useState, useEffect } from 'react';
import {
  AlertCircle,
  Coffee,
  Loader2,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import client, { normalizeError } from '../../api/client.js';
import toast from 'react-hot-toast';

export default function MenuFormModal({
  menu = null,
  categories = [],
  onClose,
  onSuccess,
}) {
  const isEditing = !!menu?.id;

  const [name, setName] = useState(menu?.name || '');
  const [description, setDescription] = useState(menu?.description || '');
  const [price, setPrice] = useState(menu?.price ?? '');
  const [category, setCategory] = useState(menu?.category || '');
  const [variants, setVariants] = useState(
    Array.isArray(menu?.variants) && menu.variants.length > 0
      ? menu.variants
      : []
  );
  const [imageUrl, setImageUrl] = useState(menu?.image_url || '');
  const [isFeatured, setIsFeatured] = useState(menu?.is_featured ?? false);
  const [isAvailable, setIsAvailable] = useState(menu?.is_available ?? true);

  const [fieldErrors, setFieldErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    document.body.classList.add('overlay-open');
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', closeOnEscape);

    return () => {
      document.removeEventListener('keydown', closeOnEscape);
      document.body.classList.remove('overlay-open');
    };
  }, [onClose]);

  // Add a new empty variant
  const handleAddVariant = () => {
    if (variants.length >= 10) {
      toast.error('Maksimal 10 varian');
      return;
    }
    setVariants([...variants, { name: '', extra_price: 0 }]);
  };

  const handleUpdateVariant = (index, field, value) => {
    const updated = [...variants];
    updated[index] = {
      ...updated[index],
      [field]: field === 'extra_price' ? Number(value) || 0 : value,
    };
    setVariants(updated);
  };

  const handleRemoveVariant = (index) => {
    setVariants(variants.filter((_, i) => i !== index));
  };

  // Upload handler
  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.mimetype || file.type)) {
      toast.error('Tipe file harus JPEG, PNG, atau WebP');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      toast.error('Ukuran file maksimal 2 MB');
      return;
    }

    setIsUploading(true);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('folder', 'menus');

    try {
      const res = await client.post('/admin/uploads', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setImageUrl(res.data.data.url);
      toast.success('Foto berhasil diunggah');
    } catch (err) {
      toast.error(normalizeError(err).message || 'Gagal mengunggah foto');
    } finally {
      setIsUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFieldErrors({});
    setGeneralError('');

    // Filter out completely empty variants
    const validVariants = variants
      .filter((v) => v.name && v.name.trim())
      .map((v) => ({ name: v.name.trim(), extra_price: Number(v.extra_price) || 0 }));

    const payload = {
      name: name.trim(),
      description: description.trim() || null,
      price: Number(price),
      category: category.trim(),
      variants: validVariants,
      image_url: imageUrl || null,
      is_featured: isFeatured,
      is_available: isAvailable,
    };

    setIsSubmitting(true);
    try {
      if (isEditing) {
        await client.put(`/admin/menus/${menu.id}`, payload);
        toast.success('Menu berhasil diperbarui');
      } else {
        await client.post('/admin/menus', payload);
        toast.success('Menu berhasil ditambahkan');
      }
      onSuccess();
      onClose();
    } catch (err) {
      const errorObj = normalizeError(err);
      if (errorObj.details && Array.isArray(errorObj.details)) {
        const errors = {};
        errorObj.details.forEach((d) => {
          errors[d.field] = d.message;
        });
        setFieldErrors(errors);
      } else {
        setGeneralError(errorObj.message || 'Gagal menyimpan menu');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-espresso/60 p-0 backdrop-blur-sm md:items-center md:p-6"
      role="presentation"
    >
      <button
        type="button"
        className="absolute inset-0 cursor-default"
        onClick={onClose}
        aria-label="Tutup formulir menu"
      />

      <div
        className="relative z-10 flex max-h-[94dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-[2rem] border border-line bg-surface shadow-lift md:rounded-[2rem]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="menu-form-title"
      >
        <div className="flex items-center justify-between gap-4 border-b border-line bg-cream/60 px-5 py-5 md:px-7">
          <div>
            <p className="text-[0.6rem] font-semibold uppercase tracking-[0.16em] text-sage">
              {isEditing ? 'Perbarui menu' : 'Menu baru'}
            </p>
            <h2
              id="menu-form-title"
              className="mt-1 font-display text-2xl leading-none text-espresso md:text-3xl"
            >
              {isEditing ? 'Ubah Menu' : 'Tambah Menu Baru'}
            </h2>
          </div>
          <button type="button" onClick={onClose} className="icon-btn" aria-label="Tutup formulir menu">
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-6 overflow-y-auto px-5 py-6 md:px-7">
            {generalError && (
              <div
                className="flex items-start gap-3 rounded-2xl border border-terracotta/25 bg-terracotta/5 p-4 text-sm leading-6 text-espresso-soft"
                role="alert"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-terracotta" aria-hidden="true" />
                <span>{generalError}</span>
              </div>
            )}

            <div>
              <label htmlFor="menu-name" className="field-label">
                Nama Menu <span className="text-terracotta">*</span>
              </label>
              <input
                id="menu-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Klepon Milky Coffee"
                className={`input ${fieldErrors.name ? 'input-error' : ''}`}
              />
              {fieldErrors.name && <p className="field-error">{fieldErrors.name}</p>}
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label htmlFor="menu-category" className="field-label">
                  Kategori <span className="text-terracotta">*</span>
                </label>
                <input
                  id="menu-category"
                  type="text"
                  list="category-suggestions"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="Kopi, Non-Kopi, Makanan..."
                  className={`input ${fieldErrors.category ? 'input-error' : ''}`}
                />
                <datalist id="category-suggestions">
                  {categories.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
                {fieldErrors.category && <p className="field-error">{fieldErrors.category}</p>}
              </div>

              <div>
                <label htmlFor="menu-price" className="field-label">
                  Harga Dasar (Rupiah) <span className="text-terracotta">*</span>
                </label>
                <input
                  id="menu-price"
                  type="number"
                  min="0"
                  max="10000000"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="25000"
                  className={`input ${fieldErrors.price ? 'input-error' : ''}`}
                />
                {fieldErrors.price && <p className="field-error">{fieldErrors.price}</p>}
              </div>
            </div>

            <div>
              <label htmlFor="menu-description" className="field-label">
                Deskripsi Menu (opsional)
              </label>
              <textarea
                id="menu-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ceritakan rasa, bahan, atau keunikan menu ini..."
                rows={3}
                maxLength={1000}
                className={`input resize-none ${fieldErrors.description ? 'input-error' : ''}`}
              />
              {fieldErrors.description && <p className="field-error">{fieldErrors.description}</p>}
            </div>

            <div>
              <span className="field-label">
                Foto menu (JPEG, PNG, WebP, maksimal 2 MB)
              </span>
              <div className="flex items-center gap-4">
                {imageUrl ? (
                  <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl border border-line bg-cream">
                    <img src={imageUrl} alt="Preview foto menu" className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setImageUrl('')}
                      className="absolute right-1.5 top-1.5 flex h-8 w-8 items-center justify-center rounded-full bg-espresso/75 text-white backdrop-blur transition hover:bg-terracotta"
                      aria-label="Hapus foto menu"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                ) : (
                  <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl border border-dashed border-line bg-cream/60 text-muted">
                    <Coffee className="h-8 w-8" aria-hidden="true" />
                  </div>
                )}

                <div className="flex-1 space-y-2">
                  <input
                    type="file"
                    id="menu-photo"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileChange}
                    disabled={isUploading}
                    className="hidden"
                  />
                  <label htmlFor="menu-photo" className="btn btn-outline cursor-pointer">
                    {isUploading ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Upload className="h-4 w-4 text-terracotta" aria-hidden="true" />
                    )}
                    {isUploading ? 'Mengunggah…' : 'Pilih Foto'}
                  </label>
                  <p className="text-[0.68rem] leading-5 text-muted">
                    Foto akan disimpan otomatis di Supabase Storage.
                  </p>
                </div>
              </div>
            </div>

            <div className="border-t border-line pt-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="field-label mb-0">Pilihan Varian (opsional)</span>
                <button type="button" onClick={handleAddVariant} className="btn btn-outline btn-sm">
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Tambah Varian
                </button>
              </div>

              {variants.length === 0 ? (
                <p className="mt-3 rounded-2xl border border-dashed border-line bg-cream/40 px-4 py-3 text-xs leading-5 text-muted">
                  Menu ini belum memiliki varian (misal: Panas, Dingin, Ekstra Shot).
                </p>
              ) : (
                <div className="mt-3 space-y-2">
                  {variants.map((v, idx) => (
                    <div
                      key={idx}
                      className="flex flex-col gap-2 rounded-2xl border border-line bg-cream/40 p-2.5 sm:flex-row sm:items-center"
                    >
                      <input
                        type="text"
                        value={v.name}
                        onChange={(e) => handleUpdateVariant(idx, 'name', e.target.value)}
                        placeholder="Nama Varian (contoh: Iced)"
                        aria-label={`Nama varian ${idx + 1}`}
                        className="input flex-1"
                      />
                      <div className="flex items-center gap-1.5 sm:w-44">
                        <span className="text-xs font-medium text-muted">+Rp</span>
                        <input
                          type="number"
                          min="0"
                          value={v.extra_price}
                          onChange={(e) => handleUpdateVariant(idx, 'extra_price', e.target.value)}
                          placeholder="3000"
                          aria-label={`Harga tambahan varian ${idx + 1}`}
                          className="input flex-1"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveVariant(idx)}
                        className="icon-btn shrink-0 hover:border-terracotta/40 hover:text-terracotta"
                        aria-label={`Hapus varian ${idx + 1}`}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="grid gap-3 border-t border-line pt-5 sm:grid-cols-2">
              <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-line bg-cream/40 p-4 transition hover:border-espresso/20">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-terracotta"
                />
                <span>
                  <span className="block text-sm font-semibold text-espresso">Menu unggulan</span>
                  <span className="mt-0.5 block text-xs leading-5 text-muted">
                    Tampil di beranda sebagai pilihan utama.
                  </span>
                </span>
              </label>

              <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-line bg-cream/40 p-4 transition hover:border-espresso/20">
                <input
                  type="checkbox"
                  checked={isAvailable}
                  onChange={(e) => setIsAvailable(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-terracotta"
                />
                <span>
                  <span className="block text-sm font-semibold text-espresso">Tersedia</span>
                  <span className="mt-0.5 block text-xs leading-5 text-muted">
                    Menu bisa dipesan pelanggan saat ini.
                  </span>
                </span>
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-line bg-cream/60 px-5 py-4 md:px-7">
            <button type="button" onClick={onClose} className="btn btn-outline">
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting || isUploading}
              className="btn btn-primary"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Menyimpan…
                </>
              ) : (
                'Simpan Menu'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
