import React from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, MapPin } from 'lucide-react';
import ImageWithFallback from '../../components/ImageWithFallback.jsx';
import { formatTanggal } from '../../lib/format.js';
import { getEventImage } from '../../lib/media.js';

const SHORT_MONTHS_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

function parseDateParts(dateString) {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) {
    return { day: '--', month: '---', isPast: false };
  }
  const day = String(date.getDate()).padStart(2, '0');
  const month = SHORT_MONTHS_ID[date.getMonth()] || '';
  const isPast = date.getTime() < Date.now();
  return { day, month, isPast };
}

/**
 * Craft Blog List row item (blog-list.html layout-list) used for Agenda Himar on Home & Events page.
 */
export default function CraftEventListItem({ event }) {
  const { day, month, isPast } = parseDateParts(event.event_date);

  return (
    <article
      className="blog-posts-list post type-post status-publish format-standard craft-event-row smoove"
      data-minwidth="769"
      data-offset="15%"
    >
      <div className="post-wrapper craft-event-row-inner">
        <div className="post-featured-image static craft-event-media">
          <div className="post-featured-image-hover classic craft-event-media-frame">
            <div className="post-featured-date-wrapper craft-event-date-badge">
              <div className="post-featured-date">{day}</div>
              <div className="post-featured-month">{month}</div>
            </div>

            <ImageWithFallback
              src={getEventImage(event)}
              alt={`Poster ${event.title}`}
              aspectRatio="h-full min-h-[168px] w-full md:min-h-[240px]"
              fallbackLabel="Poster event belum tersedia"
            />
          </div>
        </div>

        <div className="post-content-wrapper craft-event-content">
          <div className="post-header">
            <div className="craft-event-meta-top">
              <span className={`craft-event-status ${isPast ? 'is-past' : 'is-upcoming'}`}>
                {isPast ? 'Selesai' : 'Mendatang'}
              </span>
              <span className="craft-event-full-date">
                <CalendarDays className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {formatTanggal(event.event_date)}
              </span>
            </div>

            <div className="post-header-title">
              <h3 className="craft-event-title">{event.title}</h3>
            </div>

            {event.location && (
              <div className="post-detail single-post craft-event-location">
                <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{event.location}</span>
              </div>
            )}
          </div>

          <div className="post-header-wrapper craft-event-body">
            {event.description && <p className="craft-event-desc">{event.description}</p>}

            <div className="post-button-wrapper">
              <Link
                className="continue-reading craft-continue-link"
                to={`/events/${event.id}`}
                target="_blank"
                rel="noopener"
                aria-label={`Lihat detail ${event.title} (buka di tab baru)`}
              >
                Lihat detail
                <span aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
