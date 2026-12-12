import React, { useState } from 'react';
import { Clock3, MapPin } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import ImageWithFallback from '../../components/ImageWithFallback.jsx';
import { getEventImage } from '../../lib/media.js';

const TZ = 'Asia/Jakarta';
const part = (iso, opts) => new Intl.DateTimeFormat('id-ID', { timeZone: TZ, ...opts }).format(new Date(iso));

/**
 * Baris event dengan tanggal besar di kiri. Deskripsi panjang bisa dibuka
 * (pola expandable card 21st.dev), poster di kanan.
 */
export default function EventCard({ event }) {
  const [open, setOpen] = useState(false);
  const isPast = new Date(event.event_date).getTime() < Date.now();
  const image = getEventImage(event);
  const longDesc = (event.description || '').length > 140;
  const descId = `event-desc-${event.id}`;

  return (
    <article className={`grid grid-cols-[4.5rem_1fr] gap-x-5 gap-y-4 border-b border-line py-7 sm:grid-cols-[6rem_1fr_11rem] sm:gap-x-8 ${isPast ? 'opacity-70' : ''}`}>
      <div className={`flex flex-col items-center justify-center self-start rounded-2xl py-3 text-center ${isPast ? 'bg-crema' : 'bg-sand text-roast'}`}>
        <span className="text-xs font-medium capitalize">{part(event.event_date, { weekday: 'short' })}</span>
        <span className="display text-4xl leading-none [color:inherit] sm:text-5xl">{part(event.event_date, { day: 'numeric' })}</span>
        <span className="text-xs font-medium capitalize">{part(event.event_date, { month: 'short' })}</span>
      </div>

      <div className="min-w-0">
        <h3 className="headline text-2xl md:text-3xl">{event.title}</h3>
        <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-husk">
          <span className="inline-flex items-center gap-1.5">
            <Clock3 className="h-4 w-4" aria-hidden="true" />
            {part(event.event_date, { hour: '2-digit', minute: '2-digit' })} WIB
          </span>
          {event.location && (
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4" aria-hidden="true" />
              {event.location}
            </span>
          )}
        </p>

        {event.description && (
          <>
            <AnimatePresence initial={false} mode="wait">
              <motion.p
                key={open ? 'full' : 'short'}
                id={descId}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className={`mt-3 max-w-[60ch] leading-7 text-foam/75 ${open || !longDesc ? '' : 'line-clamp-2'}`}
              >
                {event.description}
              </motion.p>
            </AnimatePresence>
            {longDesc && (
              <button
                type="button"
                onClick={() => setOpen((o) => !o)}
                aria-expanded={open}
                aria-controls={descId}
                className="link-night min-h-10 text-sm"
              >
                {open ? 'Tampilkan lebih sedikit' : 'Baca selengkapnya'}
              </button>
            )}
          </>
        )}
      </div>

      {image && (
        <div className="col-span-2 sm:col-span-1">
          <ImageWithFallback tone="night" src={image} alt={`Poster ${event.title}`} aspectRatio="aspect-[4/3]" rounded="rounded-2xl" fallbackLabel="" />
        </div>
      )}
    </article>
  );
}
