import React, { useEffect, useId, useState } from 'react';
import { Trash2, Upload, AlertCircle } from 'lucide-react';
import client, { normalizeError } from '../../api/client.js';
import Sheet from '../../components/Sheet.jsx';
import HimarEmblem from '../../components/fx/HimarEmblem.jsx';
import toast from 'react-hot-toast';

const inputBase =
  'mt-2 min-h-12 w-full rounded-2xl border bg-roast px-4 text-base text-foam placeholder:text-husk/80 transition-colors focus:border-sand sm:text-sm';

// Konversi ISO ke nilai datetime-local WIB (UTC+7).
const formatIsoToInput = (isoStr) => {
  if (!isoStr) return '';
  try {
    const d = new Date(isoStr);
    const offset = 7 * 60;
    const local = new Date(d.getTime() + (offset + d.getTimezoneOffset()) * 60000);
    return local.toISOString().slice(0, 16);
  } catch {
    return '';
  }
};

export default function EventFormModal({
  open = false,
  event = null,
  onClose,
  onSuccess,
}) {
  const formId = useId();
  const isEditing = Boolean(event?.id);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [location, setLocation] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [isPublished, setIsPublished] = useState(true);

  const [fieldErrors, setFieldErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTitle(event?.title || '');
    setDescription(event?.description || '');
    setEventDate(formatIsoToInput(event?.event_date));
    setLocation(event?.location || '');
    setImageUrl(event?.image_url || '');
    setIsPublished(event?.is_published ?? true);
    setFieldErrors({});
    setGeneralError('');
  }, [open, event]);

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
    formData.append('folder', 'events');

    try {
      const res = await client.post('/admin/uploads', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setImageUrl(res.data.data.url);
      toast.success('Poster event berhasil diunggah');
    } catch (err) {
      toast.error(normalizeError(err).message || 'Gagal mengunggah poster');
    } finally {
      setIsUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFieldErrors({});
    setGeneralError('');

    if (!eventDate) {
      setFieldErrors({ event_date: 'Tanggal event wajib diisi' });
      return;
    }

    const isoDate = new Date(eventDate).toISOString();

    const payload = {
      title: title.trim(),
      description: description.trim() || null,
      event_date: isoDate,
      location: location.trim() || null,
      image_url: imageUrl || null,
      is_published: isPublished,
    };

    setIsSubmitting(true);
    try {
      if (isEditing) {
        await client.put(`/admin/events/${event.id}`, payload);
        toast.success('Event berhasil diperbarui');
      } else {
        await client.post('/admin/events', payload);
        toast.success('Event berhasil dibuat');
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
        setGeneralError(errorObj.message || 'Gagal menyimpan event');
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
      title={isEditing ? 'Ubah event' : 'Tambah event baru'}
      description={
        isEditing
          ? 'Perbarui jadwal, lokasi, poster, atau status terbit event ini.'
          : 'Buat jadwal acara baru untuk ditampilkan di halaman event Himar.'
      }
      desktopWidth="32rem"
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
              'Simpan event'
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
          <label htmlFor="event-title" className="block text-sm font-semibold text-foam">
            Judul event <span className="text-sand">*</span>
          </label>
          <input
            id="event-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Contoh: Live Acoustic Night"
            aria-invalid={Boolean(fieldErrors.title)}
            className={`${inputBase} ${fieldErrors.title ? 'border-sand' : 'border-line-strong'}`}
          />
          {fieldErrors.title && (
            <p className="mt-1.5 text-xs text-sand" role="alert">
              {fieldErrors.title}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="event-date" className="block text-sm font-semibold text-foam">
            Tanggal & waktu (WIB) <span className="text-sand">*</span>
          </label>
          <input
            id="event-date"
            type="datetime-local"
            value={eventDate}
            onChange={(e) => setEventDate(e.target.value)}
            aria-invalid={Boolean(fieldErrors.event_date)}
            className={`${inputBase} ${
              fieldErrors.event_date ? 'border-sand' : 'border-line-strong'
            }`}
          />
          {fieldErrors.event_date && (
            <p className="mt-1.5 text-xs text-sand" role="alert">
              {fieldErrors.event_date}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="event-location" className="block text-sm font-semibold text-foam">
            Lokasi atau panggung (opsional)
          </label>
          <input
            id="event-location"
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Contoh: Area indoor, Himar Coffee"
            className={`${inputBase} border-line-strong`}
          />
        </div>

        <div>
          <label htmlFor="event-description" className="block text-sm font-semibold text-foam">
            Deskripsi event (opsional)
          </label>
          <textarea
            id="event-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Jelaskan detail acara, pengisi acara, atau ketentuan peserta"
            rows={3}
            maxLength={2000}
            className="mt-2 w-full resize-none rounded-2xl border border-line-strong bg-roast px-4 py-3 text-base leading-6 text-foam placeholder:text-husk/80 transition-colors focus:border-sand sm:text-sm"
          />
        </div>

        <div className="border-t border-line pt-5">
          <p className="text-sm font-semibold text-foam">Poster atau foto event</p>
          <p className="mt-0.5 text-xs text-husk">Format JPEG, PNG, atau WebP maksimal 2 MB.</p>
          <div className="mt-3 flex items-center gap-4">
            {imageUrl ? (
              <div className="h-20 w-28 shrink-0 overflow-hidden rounded-2xl border border-line-strong bg-roast">
                <img
                  src={imageUrl}
                  alt={`Pratinjau poster ${title || 'event'}`}
                  width={112}
                  height={80}
                  className="h-full w-full object-cover"
                />
              </div>
            ) : (
              <div
                aria-hidden="true"
                className="flex h-20 w-28 shrink-0 items-center justify-center rounded-2xl border border-dashed border-line-strong bg-roast text-sand/25"
              >
                <HimarEmblem title="" className="h-9 w-auto" />
              </div>
            )}

            <div className="flex-1 space-y-2">
              <input
                type="file"
                id="event-photo"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                disabled={isUploading}
                className="sr-only"
              />
              <div className="flex flex-wrap items-center gap-2">
                <label htmlFor="event-photo" className="btn-ghost min-h-11 px-4 text-xs">
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  {isUploading ? 'Mengunggah...' : imageUrl ? 'Ganti poster' : 'Pilih poster'}
                </label>
                {imageUrl && (
                  <button
                    type="button"
                    onClick={() => setImageUrl('')}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line px-3.5 text-xs font-medium text-husk transition hover:border-sand hover:text-sand"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Hapus poster
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-line pt-5">
          <label className="flex min-h-12 items-start gap-3 rounded-2xl border border-line bg-roast p-4">
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
              className="mt-0.5 h-5 w-5 shrink-0 rounded accent-[var(--sand)]"
            />
            <span>
              <span className="block text-sm font-semibold text-foam">Terbitkan event</span>
              <span className="mt-0.5 block text-xs text-husk">
                Tampilkan jadwal ini ke pengunjung di halaman publik.
              </span>
            </span>
          </label>
        </div>
      </form>
    </Sheet>
  );
}
