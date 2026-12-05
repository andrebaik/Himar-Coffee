import React from 'react';
import { CalendarDays, MapPin } from 'lucide-react';
import ImageWithFallback from '../../components/ImageWithFallback.jsx';
import { formatTanggal } from '../../lib/format.js';
import { getEventImage } from '../../lib/media.js';

export default function EventCard({ event, featured = false, compact = false }) {
  const eventTime = new Date(event.event_date).getTime();
  const isPast = eventTime < Date.now();

  if (compact) {
    return (
      <article className="grid gap-4 border-b border-[#d3c3ad] pb-6 transition-all duration-300 ease-[var(--ease-out-quart)] hover:pl-2 sm:grid-cols-[8rem_1fr] sm:items-start">
        <div className="border-l-2 border-[#b5451d] pl-3.5">
          <p className="text-[0.62rem] font-bold uppercase tracking-[0.18em] text-[#38533b]">
            {isPast ? 'Arsip' : 'Mendatang'}
          </p>
          <p className="mt-2 text-xs leading-5 text-[#594d44]">{formatTanggal(event.event_date)}</p>
        </div>
        <div>
          <h3 className="text-2xl font-medium leading-[1.08] text-[#1a110c]">{event.title}</h3>
          {event.location && (
            <p className="mt-3 flex items-center gap-2 text-xs text-[#594d44]">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#b5451d]" aria-hidden="true" />
              {event.location}
            </p>
          )}
        </div>
      </article>
    );
  }

  return (
    <article
      className={`group overflow-hidden border border-[#1a110c]/15 bg-[#fbf7f0] transition-all duration-500 ease-[var(--ease-out-quart)] hover:-translate-y-1 hover:border-[#1a110c]/30 hover:shadow-[0_20px_45px_rgba(26,17,12,0.09)] ${
        featured ? 'grid md:grid-cols-[1.2fr_0.8fr]' : 'flex flex-col'
      }`}
    >
      <div
        className={`image-frame bg-[#e6dac6] ${
          featured ? 'min-h-[22rem] md:min-h-[30rem]' : 'aspect-[4/3]'
        }`}
      >
        <ImageWithFallback
          src={getEventImage(event)}
          alt={`Poster ${event.title}`}
          aspectRatio="h-full w-full"
          fallbackLabel="Poster event belum tersedia"
          className="h-full transition duration-700 ease-out group-hover:scale-[1.04]"
        />
        <span
          className={`absolute left-0 top-5 px-3.5 py-1 text-[0.6rem] font-bold uppercase tracking-[0.2em] text-[#fbf7f0] ${
            isPast ? 'bg-[#594d44]' : 'bg-[#1a110c]'
          }`}
        >
          {isPast ? 'Selesai' : 'Mendatang'}
        </span>
      </div>

      <div className={`flex flex-1 flex-col justify-between gap-8 p-7 ${featured ? 'md:p-12' : ''}`}>
        <div>
          <p className="flex items-start gap-2 text-[0.68rem] font-bold uppercase tracking-[0.16em] text-[#b5451d]">
            <CalendarDays className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            {formatTanggal(event.event_date)}
          </p>
          <h3
            className={`mt-5 font-medium leading-[0.96] tracking-[-0.035em] text-[#1a110c] ${
              featured ? 'text-4xl md:text-5xl' : 'text-2xl md:text-3xl'
            }`}
          >
            {event.title}
          </h3>
          {event.description && (
            <p className="mt-5 max-w-lg text-sm leading-7 text-[#594d44]">{event.description}</p>
          )}
        </div>

        {event.location && (
          <p className="flex items-center gap-2 border-t border-[#d3c3ad] pt-4 text-xs font-semibold uppercase tracking-[0.12em] text-[#38533b]">
            <MapPin className="h-4 w-4 shrink-0 text-[#b5451d]" aria-hidden="true" />
            {event.location}
          </p>
        )}
      </div>
    </article>
  );
}
