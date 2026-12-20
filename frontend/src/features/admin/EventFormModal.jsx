import React, { useEffect, useId, useState } from 'react';
import { Trash2, Upload, AlertCircle } from 'lucide-react';
import client, { normalizeError } from '../../api/client.js';
import Sheet from '../../components/Sheet.jsx';
import DatePicker from '../../components/DatePicker.jsx';
import TimePicker from '../../components/TimePicker.jsx';
import HimarEmblem from '../../components/fx/HimarEmblem.jsx';
import toast from 'react-hot-toast';

const inputBase = 'adm-input mt-1.5';

// Ekstrak jam:menit WIB dari ISO string, atau default "18:00".
const extractTime = (isoStr) => {
  if (!isoStr) return '18:00';
  try {
    const d = new Date(isoStr);
    const offset = 7 * 60;
    const local = new Date(d.getTime() + (offset + d.getTimezoneOffset()) * 60000);
    return local.toISOString().slice(11, 16);
  } catch {
    return '18:00';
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
  const [eventDate, setEventDate] = useState(null);
  const [eventTime, setEventTime] = useState('18:00');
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
    const d = event?.event_date ? new Date(event.event_date) : null;
    setEventDate(d && !Number.isNaN(d.getTime()) ? d : null);
    setEventTime(extractTime(event?.event_date));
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

    const [hh, mm] = eventTime.split(':').map(Number);
    const merged = new Date(eventDate);
    merged.setHours(hh, mm, 0, 0);
    const isoDate = merged.toISOString();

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
      tone="admin"
      desktopWidth="32rem"
      footer={
        <div className="flex flex-col-reverse gap-2 pb-1 sm:flex-row sm:justify-end">
          <button
            type="button"
            disabled={isSubmitting || isUploading}
            onClick={onClose}
            className="adm-btn"
          >
            Batal
          </button>
          <button
            type="submit"
            form={formId}
            disabled={isSubmitting || isUploading}
            className="adm-btn-primary"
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
      <form id={formId} onSubmit={handleSubmit} className="space-y-4 px-5 py-4">
        {generalError && (
          <div
            role="alert"
            className="flex items-start gap-2 border-l-2 border-bara py-0.5 pl-3 text-sm leading-6 text-bara"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{generalError}</span>
          </div>
        )}

        <div>
          <label htmlFor="event-title" className="adm-label">
            Judul event <span className="text-husk">*</span>
          </label>
          <input
            id="event-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Contoh: Live Acoustic Night"
            aria-invalid={Boolean(fieldErrors.title)}
            className={`${inputBase} ${fieldErrors.title ? '!border-bara' : ''}`}
          />
          {fieldErrors.title && (
            <p className="mt-1 text-xs text-bara" role="alert">
              {fieldErrors.title}
            </p>
          )}
        </div>

        <div>
          <label className="adm-label">
            Tanggal (WIB) <span className="text-husk">*</span>
          </label>
          <DatePicker
            value={eventDate}
            onChange={setEventDate}
            error={fieldErrors.event_date}
            inputBase={inputBase}
          />
          {fieldErrors.event_date && (
            <p className="mt-1 text-xs text-bara" role="alert">
              {fieldErrors.event_date}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="event-time" className="adm-label">
            Jam (WIB) <span className="text-husk">*</span>
          </label>
          <TimePicker
            id="event-time"
            value={eventTime}
            onChange={setEventTime}
            inputBase={inputBase}
          />
        </div>

        <div>
          <label htmlFor="event-location" className="adm-label">
            Lokasi atau panggung (opsional)
          </label>
          <input
            id="event-location"
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Contoh: Area indoor, Himar Coffee"
            className={`${inputBase}`}
          />
        </div>

        <div>
          <label htmlFor="event-description" className="adm-label">
            Deskripsi event (opsional)
          </label>
          <textarea
            id="event-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Jelaskan detail acara, pengisi acara, atau ketentuan peserta"
            rows={3}
            maxLength={2000}
            className="adm-input mt-1.5 resize-none py-2.5 leading-6"
          />
        </div>

        <div className="border-t border-line pt-4">
          <p className="adm-label">Poster atau foto event</p>
          <p className="mt-0.5 text-xs text-husk">Format JPEG, PNG, atau WebP maksimal 2 MB.</p>
          <div className="mt-3 flex items-center gap-4">
            {imageUrl ? (
              <div className="h-20 w-28 shrink-0 overflow-hidden rounded-md border border-line-strong bg-roast">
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
                className="flex h-20 w-28 shrink-0 items-center justify-center rounded-md border border-dashed border-line-strong bg-roast text-sand/25"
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
                <label htmlFor="event-photo" className="adm-btn cursor-pointer">
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  {isUploading ? 'Mengunggah...' : imageUrl ? 'Ganti poster' : 'Pilih poster'}
                </label>
                {imageUrl && (
                  <button
                    type="button"
                    onClick={() => setImageUrl('')}
                    className="adm-btn-ghost"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Hapus poster
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-line pt-4">
          <label className="flex cursor-pointer items-start gap-3 py-1.5">
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
              className="mt-0.5 h-5 w-5 shrink-0 rounded accent-[var(--sand)]"
            />
            <span>
              <span className="adm-label">Terbitkan event</span>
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
