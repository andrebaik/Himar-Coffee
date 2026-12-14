import React, { useEffect, useId, useState } from 'react';
import { Plus, Trash2, Upload, AlertCircle } from 'lucide-react';
import client, { normalizeError } from '../../api/client.js';
import Sheet from '../../components/Sheet.jsx';
import HimarEmblem from '../../components/fx/HimarEmblem.jsx';
import toast from 'react-hot-toast';

const inputBase =
  'mt-2 min-h-12 w-full rounded-2xl border bg-roast px-4 text-base text-foam placeholder:text-husk/80 transition-colors focus:border-sand sm:text-sm';

export default function MenuFormModal({
  open = false,
  menu = null,
  categories = [],
  onClose,
  onSuccess,
}) {
  const formId = useId();
  const isEditing = Boolean(menu?.id);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState('');
  const [variants, setVariants] = useState([]);
  const [imageUrl, setImageUrl] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);
  const [isAvailable, setIsAvailable] = useState(true);

  const [fieldErrors, setFieldErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(menu?.name || '');
    setDescription(menu?.description || '');
    setPrice(menu?.price ?? '');
    setCategory(menu?.category || '');
    setVariants(
      Array.isArray(menu?.variants) && menu.variants.length > 0
        ? menu.variants.map((v) => ({ name: v.name || '', extra_price: v.extra_price ?? 0 }))
        : []
    );
    setImageUrl(menu?.image_url || '');
    setIsFeatured(menu?.is_featured ?? false);
    setIsAvailable(menu?.is_available ?? true);
    setFieldErrors({});
    setGeneralError('');
  }, [open, menu]);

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
    <Sheet
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !isSubmitting && !isUploading) onClose();
      }}
      title={isEditing ? 'Ubah menu' : 'Tambah menu baru'}
      description={
        isEditing
          ? 'Perbarui detail, harga, varian, atau ketersediaan menu ini.'
          : 'Lengkapi detail menu supaya langsung tampil di katalog pelanggan.'
      }
      desktopWidth="34rem"
      footer={
        <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <button
            type="button"
            disabled={isSubmitting || isUploading}
            onClick={onClose}
            className="btn-ghost min-h-11 px-5 text-sm disabled:opacity-45"
          >
            Batal
          </button>
          <button
            type="submit"
            form={formId}
            disabled={isSubmitting || isUploading}
            className="btn-sand min-h-11 px-6 text-sm disabled:opacity-45"
          >
            {isSubmitting ? (
              <>
                <span
                  aria-hidden="true"
                  className="h-4 w-4 animate-spin rounded-full border-2 border-roast border-t-transparent"
                />
                Menyimpan...
              </>
            ) : (
              'Simpan menu'
            )}
          </button>
        </div>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="space-y-5 px-5 pb-6 pt-2 lg:px-7">
        {generalError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-2xl border border-sand/45 bg-roast px-4 py-3 text-sm leading-6 text-sand"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{generalError}</span>
          </div>
        )}

        <div>
          <label htmlFor="menu-name" className="block text-sm font-semibold text-foam">
            Nama menu <span className="text-sand">*</span>
          </label>
          <input
            id="menu-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Contoh: Klepon Milky Coffee"
            aria-invalid={Boolean(fieldErrors.name)}
            className={`${inputBase} ${fieldErrors.name ? 'border-sand' : 'border-line-strong'}`}
          />
          {fieldErrors.name && (
            <p className="mt-1.5 text-xs text-sand" role="alert">
              {fieldErrors.name}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="menu-category" className="block text-sm font-semibold text-foam">
              Kategori <span className="text-sand">*</span>
            </label>
            <input
              id="menu-category"
              type="text"
              list="category-suggestions"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Signature Coffee, Coffee Based..."
              aria-invalid={Boolean(fieldErrors.category)}
              className={`${inputBase} ${
                fieldErrors.category ? 'border-sand' : 'border-line-strong'
              }`}
            />
            <datalist id="category-suggestions">
              {categories.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
            {fieldErrors.category && (
              <p className="mt-1.5 text-xs text-sand" role="alert">
                {fieldErrors.category}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="menu-price" className="block text-sm font-semibold text-foam">
              Harga dasar (Rp) <span className="text-sand">*</span>
            </label>
            <input
              id="menu-price"
              type="number"
              inputMode="numeric"
              min="0"
              max="10000000"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="25000"
              aria-invalid={Boolean(fieldErrors.price)}
              className={`${inputBase} tabular-nums ${
                fieldErrors.price ? 'border-sand' : 'border-line-strong'
              }`}
            />
            {fieldErrors.price && (
              <p className="mt-1.5 text-xs text-sand" role="alert">
                {fieldErrors.price}
              </p>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="menu-description" className="block text-sm font-semibold text-foam">
            Deskripsi menu (opsional)
          </label>
          <textarea
            id="menu-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Ceritakan rasa, bahan, atau keunikan menu ini"
            rows={3}
            maxLength={1000}
            aria-invalid={Boolean(fieldErrors.description)}
            className={`mt-2 w-full resize-none rounded-2xl border bg-roast px-4 py-3 text-base leading-6 text-foam placeholder:text-husk/80 transition-colors focus:border-sand sm:text-sm ${
              fieldErrors.description ? 'border-sand' : 'border-line-strong'
            }`}
          />
          {fieldErrors.description && (
            <p className="mt-1.5 text-xs text-sand" role="alert">
              {fieldErrors.description}
            </p>
          )}
        </div>

        <div className="border-t border-line pt-5">
          <p className="text-sm font-semibold text-foam">Foto menu</p>
          <p className="mt-0.5 text-xs text-husk">Format JPEG, PNG, atau WebP maksimal 2 MB.</p>
          <div className="mt-3 flex items-center gap-4">
            {imageUrl ? (
              <div className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl border border-line-strong bg-roast">
                <img
                  src={imageUrl}
                  alt={`Pratinjau foto ${name || 'menu'}`}
                  width={96}
                  height={96}
                  className="h-full w-full object-cover"
                />
              </div>
            ) : (
              <div
                aria-hidden="true"
                className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl border border-dashed border-line-strong bg-roast text-sand/25"
              >
                <HimarEmblem title="" className="h-11 w-auto" />
              </div>
            )}

            <div className="flex-1 space-y-2">
              <input
                type="file"
                id="menu-photo"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                disabled={isUploading}
                className="sr-only"
              />
              <div className="flex flex-wrap items-center gap-2">
                <label htmlFor="menu-photo" className="btn-ghost min-h-11 px-4 text-xs">
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  {isUploading ? 'Mengunggah...' : imageUrl ? 'Ganti foto' : 'Pilih foto'}
                </label>
                {imageUrl && (
                  <button
                    type="button"
                    onClick={() => setImageUrl('')}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line px-3.5 text-xs font-medium text-husk transition hover:border-sand hover:text-sand"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Hapus foto
                  </button>
                )}
              </div>
              <p className="text-xs text-husk">Tersimpan otomatis di Supabase Storage.</p>
            </div>
          </div>
        </div>

        <div className="border-t border-line pt-5">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-semibold text-foam">Pilihan varian (opsional)</p>
            <button
              type="button"
              onClick={handleAddVariant}
              className="btn-ghost min-h-11 px-3.5 text-xs"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Tambah varian
            </button>
          </div>

          {variants.length === 0 ? (
            <p className="mt-2 text-xs leading-5 text-husk">
              Belum ada varian. Contoh: Panas, Dingin, atau Ekstra Shot.
            </p>
          ) : (
            <div className="mt-3 space-y-2.5">
              {variants.map((v, idx) => (
                <div
                  key={idx}
                  className="flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-roast/75 p-2.5 sm:flex-nowrap"
                >
                  <div className="min-w-0 flex-1">
                    <label htmlFor={`variant-name-${idx}`} className="sr-only">
                      Nama varian {idx + 1}
                    </label>
                    <input
                      id={`variant-name-${idx}`}
                      type="text"
                      value={v.name}
                      onChange={(e) => handleUpdateVariant(idx, 'name', e.target.value)}
                      placeholder="Nama varian (misal: Dingin)"
                      className="min-h-11 w-full rounded-xl border border-line-strong bg-roast px-3 text-sm text-foam placeholder:text-husk/80 focus:border-sand"
                    />
                  </div>
                  <div className="flex w-36 shrink-0 items-center gap-1.5">
                    <span className="text-xs text-husk">+Rp</span>
                    <label htmlFor={`variant-price-${idx}`} className="sr-only">
                      Tambahan harga varian {idx + 1}
                    </label>
                    <input
                      id={`variant-price-${idx}`}
                      type="number"
                      inputMode="numeric"
                      min="0"
                      value={v.extra_price}
                      onChange={(e) => handleUpdateVariant(idx, 'extra_price', e.target.value)}
                      placeholder="0"
                      className="min-h-11 w-full rounded-xl border border-line-strong bg-roast px-3 text-sm tabular-nums text-foam focus:border-sand"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveVariant(idx)}
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line text-husk transition hover:border-sand hover:text-sand"
                    aria-label={`Hapus varian ${idx + 1}`}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="grid gap-3 border-t border-line pt-5">
          <label className="flex min-h-12 items-start gap-3 rounded-2xl border border-line bg-roast p-4">
            <input
              type="checkbox"
              checked={isFeatured}
              onChange={(e) => setIsFeatured(e.target.checked)}
              className="mt-0.5 h-5 w-5 shrink-0 rounded accent-[var(--sand)]"
            />
            <span>
              <span className="block text-sm font-semibold text-foam">Menu unggulan</span>
              <span className="mt-0.5 block text-xs text-husk">
                Ditampilkan sebagai pilihan utama di halaman beranda.
              </span>
            </span>
          </label>

          <label className="flex min-h-12 items-start gap-3 rounded-2xl border border-line bg-roast p-4">
            <input
              type="checkbox"
              checked={isAvailable}
              onChange={(e) => setIsAvailable(e.target.checked)}
              className="mt-0.5 h-5 w-5 shrink-0 rounded accent-[var(--sand)]"
            />
            <span>
              <span className="block text-sm font-semibold text-foam">Tersedia untuk dipesan</span>
              <span className="mt-0.5 block text-xs text-husk">
                Matikan sementara bila stok menu sedang habis di kedai.
              </span>
            </span>
          </label>
        </div>
      </form>
    </Sheet>
  );
}
