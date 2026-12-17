import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, MessageCircle, Navigation } from 'lucide-react';
import client, { normalizeError } from '../api/client.js';
import EmptyState from '../components/EmptyState.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import ImageWithFallback from '../components/ImageWithFallback.jsx';
import { EventCardSkeleton } from '../components/Skeleton.jsx';
import { formatTanggal } from '../lib/format.js';
import { getEventMapsUrl } from '../lib/location.js';
import { getEventImage } from '../lib/media.js';

const NOT_FOUND_CODES = ['NOT_FOUND', 'VALIDATION_ERROR'];

export default function EventDetail() {
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchEvent = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await client.get(`/events/${encodeURIComponent(id)}`);
      setEvent(res.data.data);
    } catch (err) {
      setError(normalizeError(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchEvent();
  }, [fetchEvent]);

  useEffect(() => {
    if (!event) return undefined;
    const previousTitle = document.title;
    document.title = `${event.title} — Himar Coffee Garut`;
    return () => {
      document.title = previousTitle;
    };
  }, [event]);

  const isPast = event ? new Date(event.event_date).getTime() < Date.now() : false;
  const whatsappUrl = event
    ? `https://wa.me/62895620019593?text=${encodeURIComponent(`Halo Himar Coffee, saya ingin bertanya tentang event "${event.title}".`)}`
    : '';

  return (
    <div>
      <section className="craft-page-hero is-events-hero">
        <div className="craft-page-hero-overlay" aria-hidden="true" />
        <div className="craft-page-hero-inner">
          <span className="craft-script-kicker">
            {event ? (isPast ? 'Event Selesai' : 'Event Mendatang') : 'Agenda Himar'}
          </span>
          <h1 className="craft-page-hero-title">{event?.title || 'Detail Event'}</h1>
        </div>
      </section>

      <section className="craft-event-detail-main">
        <div className="craft-home-container">
          <Link to="/events" className="craft-inline-link">
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Semua jadwal</span>
          </Link>

          {loading ? (
            <div className="mt-8">
              <EventCardSkeleton />
            </div>
          ) : error ? (
            NOT_FOUND_CODES.includes(error.code) ? (
              <EmptyState
                title="Event tidak ditemukan"
                description="Event ini mungkin sudah dihapus atau belum dipublikasikan."
              />
            ) : (
              <div className="mt-8">
                <ErrorMessage message={error.message} onRetry={fetchEvent} />
              </div>
            )
          ) : (
            <div className="craft-event-detail-grid">
              <div className="craft-event-detail-poster">
                <ImageWithFallback
                  src={getEventImage(event)}
                  alt={`Poster ${event.title}`}
                  aspectRatio={getEventImage(event) ? 'aspect-[4/5]' : 'aspect-[16/9] md:aspect-[4/5]'}
                  fallbackLabel="Poster event belum tersedia"
                />
              </div>

              <div>
                <h2 className="craft-contact-block-heading">Tentang event</h2>
                <p className="craft-event-detail-desc">
                  {event.description || 'Penjelasan event ini belum tersedia. Tanyakan ke barista untuk info lengkapnya.'}
                </p>

                <dl className="craft-event-detail-info">
                  <div>
                    <dt>Waktu</dt>
                    <dd>{formatTanggal(event.event_date)} WIB</dd>
                  </div>
                  <div>
                    <dt>Lokasi</dt>
                    <dd>{event.location || 'Himar Coffee Garut'}</dd>
                  </div>
                </dl>

                <div className="craft-event-detail-actions">
                  <a
                    href={getEventMapsUrl(event.location)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="craft-btn-solid"
                  >
                    <Navigation className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Buka rute</span>
                  </a>
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="craft-btn-outline"
                  >
                    <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Tanya barista</span>
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
