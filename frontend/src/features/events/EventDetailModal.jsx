import React, { useEffect, useState } from 'react';
import { CalendarDays, Clock3, MapPin } from 'lucide-react';
import Sheet from '../../components/Sheet.jsx';
import { getEventImage } from '../../lib/media.js';

const TZ = 'Asia/Jakarta';
const part = (iso, opts) => new Intl.DateTimeFormat('id-ID', { timeZone: TZ, ...opts }).format(new Date(iso));

/**
 * Popup detail event: poster tampil utuh sesuai rasio asli saat diunggah
 * (tidak di-crop) + deskripsi lengkap. Memakai Sheet yang sama dengan detail menu.
 */
export default function EventDetailModal({ event, open, onClose }) {
  // Simpan event terakhir supaya isi sheet tidak kosong saat animasi menutup.
  const [cachedEvent, setCachedEvent] = useState(event);

  useEffect(() => {
    if (event) setCachedEvent(event);
  }, [event]);

  const activeEvent = event || cachedEvent;
  if (!activeEvent) return null;

  const image = getEventImage(activeEvent);

  return (
    <Sheet
      open={open}
      onOpenChange={(value) => !value && onClose()}
      title={activeEvent.title}
      desktopWidth="34rem"
    >
      <div className="px-5 pb-7 lg:px-7">
        {image && (
          <a
            href={image}
            target="_blank"
            rel="noopener noreferrer"
            className="flex justify-center"
            title="Buka poster ukuran asli"
          >
            <img
              src={image}
              alt={`Poster ${activeEvent.title}`}
              className="block h-auto max-h-[52dvh] w-auto max-w-full rounded-[var(--radius-card)] object-contain"
              loading="lazy"
            />
          </a>
        )}

        <p className="mt-5 flex flex-wrap gap-x-4 gap-y-1 text-sm text-husk">
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays className="h-4 w-4" aria-hidden="true" />
            {part(activeEvent.event_date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock3 className="h-4 w-4" aria-hidden="true" />
            {part(activeEvent.event_date, { hour: '2-digit', minute: '2-digit' })} WIB
          </span>
          {activeEvent.location && (
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4" aria-hidden="true" />
              {activeEvent.location}
            </span>
          )}
        </p>

        {activeEvent.description && (
          <p className="mt-4 max-w-[60ch] whitespace-pre-line leading-7 text-foam/75">
            {activeEvent.description}
          </p>
        )}
      </div>
    </Sheet>
  );
}
