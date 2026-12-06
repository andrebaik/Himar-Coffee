import React, { useEffect, useState } from 'react';
import { Clock3, History } from 'lucide-react';
import client, { normalizeError } from '../api/client.js';
import EventCard from '../features/events/EventCard.jsx';
import { EventCardSkeleton } from '../components/Skeleton.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';

export default function Events() {
  const [scope, setScope] = useState('upcoming');
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchEvents = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await client.get(`/events?scope=${scope}`);
      setEvents(res.data.data || []);
    } catch (err) {
      setError(normalizeError(err).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, [scope]);

  return (
    <div>
      <section className="relative overflow-hidden pb-8 pt-10 md:pb-10 md:pt-16">
        <div
          className="pointer-events-none absolute -left-24 top-0 h-72 w-72 rounded-full bg-sage/10 blur-3xl"
          aria-hidden="true"
        />
        <div className="site-container relative">
          <div className="max-w-3xl">
            <span className="eyebrow">Agenda Himar</span>
            <h1 className="display-title text-balance mt-5 text-[clamp(2.5rem,5.5vw,4.6rem)]">
              Kegiatan kecil yang membuat kedai terasa ramai.
            </h1>
            <p className="mt-5 max-w-xl text-sm leading-7 text-muted md:text-base">
              Simpan jadwal yang ingin kamu datangi, lalu ajak teman untuk bertemu di
              Himar.
            </p>
          </div>
        </div>
      </section>

      <section className="pb-20 md:pb-28">
        <div className="site-container">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div
              className="inline-flex w-fit items-center gap-1 rounded-full border border-line bg-surface p-1 shadow-soft"
              role="tablist"
              aria-label="Filter jadwal event"
            >
              <button
                type="button"
                role="tab"
                aria-selected={scope === 'upcoming'}
                onClick={() => setScope('upcoming')}
                className={`inline-flex min-h-10 items-center gap-2 rounded-full px-4 text-sm font-medium transition ${
                  scope === 'upcoming'
                    ? 'bg-espresso text-cream shadow-soft'
                    : 'text-muted hover:text-espresso'
                }`}
              >
                <Clock3 className="h-4 w-4" aria-hidden="true" />
                Mendatang
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={scope === 'past'}
                onClick={() => setScope('past')}
                className={`inline-flex min-h-10 items-center gap-2 rounded-full px-4 text-sm font-medium transition ${
                  scope === 'past'
                    ? 'bg-espresso text-cream shadow-soft'
                    : 'text-muted hover:text-espresso'
                }`}
              >
                <History className="h-4 w-4" aria-hidden="true" />
                Sudah berlalu
              </button>
            </div>

            <p className="text-xs text-muted">
              {loading ? 'Memuat agenda…' : `${events.length} kegiatan`}
            </p>
          </div>

          <div className="mt-8">
            {error ? (
              <ErrorMessage message={error} onRetry={fetchEvents} />
            ) : loading ? (
              <div className="grid gap-5 md:grid-cols-3">
                <EventCardSkeleton />
                <EventCardSkeleton />
                <EventCardSkeleton />
              </div>
            ) : events.length === 0 ? (
              <EmptyState
                title={scope === 'upcoming' ? 'Belum ada event mendatang' : 'Belum ada arsip event'}
                description={
                  scope === 'upcoming'
                    ? 'Jadwal baru akan muncul setelah dipublikasikan dari panel admin.'
                    : 'Riwayat kegiatan yang sudah selesai akan muncul di sini.'
                }
              />
            ) : (
              <div className="grid gap-8">
                <EventCard event={events[0]} featured />
                {events.length > 1 && (
                  <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                    {events.slice(1).map((event) => (
                      <EventCard key={event.id} event={event} />
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
