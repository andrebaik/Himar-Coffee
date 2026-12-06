import React, { useState, useEffect } from 'react';
import { AlertCircle, Calendar, Loader2, Upload, X } from 'lucide-react';
import client, { normalizeError } from '../../api/client.js';
import toast from 'react-hot-toast';

export default function EventFormModal({
  event = null,
  onClose,
  onSuccess,
}) {
  const isEditing = !!event?.id;

  // Format initial ISO date to local input datetime-local string (YYYY-MM-DDTHH:mm)
  const formatIsoToInput = (isoStr) => {
    if (!isoStr) return '';
    try {
      const d = new Date(isoStr);
      // Format to Asia/Jakarta local ISO without timezone suffix
      const offset = 7 * 60; // WIB is UTC+7
      const local = new Date(d.getTime() + (offset + d.getTimezoneOffset()) * 60000);
      return local.toISOString().slice(0, 16);
    } catch {
      return '';
    }
  };

  const [title, setTitle] = useState(event?.title || '');
  const [description, setDescription] = useState(event?.description || '');
  const [eventDate, setEventDate] = useState(formatIsoToInput(event?.event_date));
  const [location, setLocation] = useState(event?.location || '');
  const [imageUrl, setImageUrl] = useState(event?.image_url || '');
  const [isPublished, setIsPublished] = useState(event?.is_published ?? true);

  const [fieldErrors, setFieldErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    document.body.classList.add('overlay-open');
    const closeOnEscape = (event_) => {
      if (event_.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', closeOnEscape);

    return () => {
      document.removeEventListener('keydown', closeOnEscape);
      document.body.classList.remove('overlay-open');
    };
  }, [onClose]);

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
    formData.append('folder', 'events');

    try {
      const res = await client.post('/admin/uploads', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setImageUrl(res.data.data.url);
      toast.success('Foto event berhasil diunggah');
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

    if (!eventDate) {
      setFieldErrors({ event_date: 'Tanggal event wajib diisi' });
      return;
    }

    // Convert datetime-local to ISO string with Asia/Jakarta (+07:00)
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
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-espresso/60 p-0 backdrop-blur-sm md:items-center md:p-6"
      role="presentation"
    >
      <button
        type="button"
        className="absolute inset-0 cursor-default"
        onClick={onClose}
        aria-label="Tutup formulir event"
      />

      <div
        className="relative z-10 flex max-h-[94dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[2rem] border border-line bg-surface shadow-lift md:rounded-[2rem]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="event-form-title"
      >
        <div className="flex items-center justify-between gap-4 border-b border-line bg-cream/60 px-5 py-5 md:px-7">
          <div>
            <p className="text-[0.6rem] font-semibold uppercase tracking-[0.16em] text-sage">
              {isEditing ? 'Perbarui event' : 'Event baru'}
            </p>
            <h2
              id="event-form-title"
              className="mt-1 font-display text-2xl leading-none text-espresso md:text-3xl"
            >
              {isEditing ? 'Ubah Event' : 'Tambah Event Baru'}
            </h2>
          </div>
          <button type="button" onClick={onClose} className="icon-btn" aria-label="Tutup formulir event">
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
              <label htmlFor="event-title" className="field-label">
                Judul Event <span className="text-terracotta">*</span>
              </label>
              <input
                id="event-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Live Acoustic Night"
                className={`input ${fieldErrors.title ? 'input-error' : ''}`}
              />
              {fieldErrors.title && <p className="field-error">{fieldErrors.title}</p>}
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label htmlFor="event-date" className="field-label">
                  Tanggal & Waktu (WIB) <span className="text-terracotta">*</span>
                </label>
                <input
                  id="event-date"
                  type="datetime-local"
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className={`input ${fieldErrors.event_date ? 'input-error' : ''}`}
                />
                {fieldErrors.event_date && <p className="field-error">{fieldErrors.event_date}</p>}
              </div>

              <div>
                <label htmlFor="event-location" className="field-label">
                  Lokasi / Panggung (opsional)
                </label>
                <input
                  id="event-location"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Contoh: Panggung Indoor, Himar Coffee"
                  className="input"
                />
              </div>
            </div>

            <div>
              <label htmlFor="event-description" className="field-label">
                Deskripsi Event
              </label>
              <textarea
                id="event-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Jelaskan detail acara, pengisi acara, atau ketentuan peserta..."
                rows={3}
                maxLength={2000}
                className="input resize-none"
              />
            </div>

            <div>
              <span className="field-label">Poster / Foto Event</span>
              <div className="flex items-center gap-4">
                {imageUrl ? (
                  <div className="relative h-20 w-28 shrink-0 overflow-hidden rounded-2xl border border-line bg-cream">
                    <img src={imageUrl} alt="Preview poster event" className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setImageUrl('')}
                      className="absolute right-1.5 top-1.5 flex h-8 w-8 items-center justify-center rounded-full bg-espresso/75 text-white backdrop-blur transition hover:bg-terracotta"
                      aria-label="Hapus poster event"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                ) : (
                  <div className="flex h-20 w-28 shrink-0 items-center justify-center rounded-2xl border border-dashed border-line bg-cream/60 text-muted">
                    <Calendar className="h-6 w-6" aria-hidden="true" />
                  </div>
                )}

                <div className="flex-1 space-y-2">
                  <input
                    type="file"
                    id="event-photo"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileChange}
                    disabled={isUploading}
                    className="hidden"
                  />
                  <label htmlFor="event-photo" className="btn btn-outline cursor-pointer">
                    {isUploading ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Upload className="h-4 w-4 text-terracotta" aria-hidden="true" />
                    )}
                    {isUploading ? 'Mengunggah…' : 'Pilih Poster'}
                  </label>
                  <p className="text-[0.68rem] leading-5 text-muted">
                    Unggah poster agar event lebih mudah dikenali.
                  </p>
                </div>
              </div>
            </div>

            <div className="border-t border-line pt-5">
              <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-line bg-cream/40 p-4 transition hover:border-espresso/20">
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-terracotta"
                />
                <span>
                  <span className="block text-sm font-semibold text-espresso">Terbitkan event</span>
                  <span className="mt-0.5 block text-xs leading-5 text-muted">
                    Tampilkan event ini ke halaman publik Himar.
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
                'Simpan Event'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
