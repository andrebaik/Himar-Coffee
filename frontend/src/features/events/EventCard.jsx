import React from 'react';
import { CalendarDays, MapPin } from 'lucide-react';
import ImageWithFallback from '../../components/ImageWithFallback.jsx';
import { formatTanggal, formatTanggalBadge } from '../../lib/format.js';
import { getEventImage } from '../../lib/media.js';

export default function EventCard({ event, featured = false, compact = false }) {
  const eventTime = new Date(event.event_date).getTime();
  const isPast = eventTime < Date.now();
  const badge = formatTanggalBadge(event.event_date);

  if (compact) {
    return (
      <article className="flex items-start gap-4 border-b border-line pb-5 last:border-0 last:pb-0">
        <div className="flex w-16 shrink-0 flex-col items-center rounded-2xl bg-cream-deep px-2 py-2.5">
          <span className="font-display text-2xl leading-none text-espresso">{badge.day}</span>
          <span className="mt-1 text-[0.6rem] font-semibold uppercase tracking-[0.1em] text-muted">
            {badge.month}
          </span>
        </div>
        <div className="min-w-0">
          <p className="text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-sage">
            {isPast ? 'Selesai' : 'Mendatang'}
          </p>
          <h3 className="mt-1.5 font-display text-xl leading-tight text-espresso">{event.title}</h3>
          {event.location && (
            <p className="mt-2 flex items-center gap-1.5 text-xs text-muted">
              <MapPin className="h-3.5 w-3.5 text-terracotta" aria-hidden="true" />
              {event.location}
            </p>
          )}
        </div>
      </article>
    );
  }

  return (
    <article
      className={`group card card-hover overflow-hidden ${
        featured ? 'grid md:grid-cols-[1.05fr_0.95fr]' : ''
      }`}
    >
      <div
        className={`relative overflow-hidden ${
          featured ? 'h-[19rem] md:h-[27rem]' : 'aspect-[16/10]'
        }`}
      >
        <ImageWithFallback
          src={getEventImage(event)}
          alt={`Visual ${event.title}`}
          aspectRatio="h-full w-full"
          fallbackLabel="Poster event belum tersedia"
          className={`h-full transition duration-700 ease-out group-hover:scale-[1.04] ${
            isPast ? 'grayscale-[35%]' : ''
          }`}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-espresso/35 via-transparent to-transparent" />
        <span
          className={`badge absolute left-4 top-4 backdrop-blur ${
            isPast ? 'bg-espresso/70 text-cream' : 'bg-cream/90 text-espresso'
          }`}
        >
          {isPast ? 'Selesai' : 'Mendatang'}
        </span>

        {!featured && (
          <div className="glass absolute bottom-3 left-3 flex w-14 flex-col items-center rounded-2xl px-2 py-2 text-espresso">
            <span className="font-display text-xl leading-none">{badge.day}</span>
            <span className="mt-1 text-[0.55rem] font-bold uppercase tracking-[0.1em]">
              {badge.month}
            </span>
          </div>
        )}
      </div>

      <div className={`flex flex-col justify-between gap-7 p-6 ${featured ? 'md:p-10' : ''}`}>
        <div>
          <p className="flex items-start gap-2 text-[0.68rem] font-semibold uppercase tracking-[0.1em] text-terracotta">
            <CalendarDays className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {formatTanggal(event.event_date)}
          </p>
          <h3
            className={`mt-4 leading-[1.02] text-espresso ${
              featured ? 'font-display text-3xl md:text-4xl' : 'font-display text-2xl'
            }`}
          >
            {event.title}
          </h3>
          {event.description && (
            <p
              className={`mt-3 text-sm leading-7 text-muted ${
                featured ? 'line-clamp-4 max-w-lg' : 'line-clamp-3'
              }`}
            >
              {event.description}
            </p>
          )}
        </div>

        {event.location && (
          <p className="flex items-center gap-2 border-t border-line pt-4 text-xs text-muted">
            <MapPin className="h-4 w-4 text-sage" aria-hidden="true" />
            {event.location}
          </p>
        )}
      </div>
    </article>
  );
}
