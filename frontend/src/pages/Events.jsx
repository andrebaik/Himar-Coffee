import React, { useEffect, useState } from 'react';
import { Clock3, History } from 'lucide-react';
import client, { normalizeError } from '../api/client.js';
import EventCard from '../features/events/EventCard.jsx';
import { EventCardSkeleton } from '../components/Skeleton.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { Reveal } from '../components/Motion.jsx';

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
      {/* Editorial Espresso Cover Band */}
      <section className="bg-[#1a110c] text-[#fbf7f0]">
        <div className="border-b border-[#f3ece0]/15">
          <div className="editorial-container flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3.5 text-[0.65rem] font-bold uppercase tracking-[0.2em] text-[#f3ece0]/62">
            <span>Agenda &amp; Komunitas · Garut</span>
            <span className="text-[#e08b65]">Jl. Patriot No. 12 · Tarogong Kidul</span>
          </div>
        </div>

        <div className="editorial-container grid gap-8 py-14 md:py-20 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
          <Reveal variant="up">
            <p className="editorial-kicker text-[#e08b65]">
              <span className="h-px w-7 bg-[#e08b65]" aria-hidden="true" />
              Agenda Himar
            </p>
            <h1 className="mt-5 max-w-2xl font-serif text-[clamp(2.6rem,5.8vw,4.8rem)] font-medium leading-[0.94] tracking-[-0.045em] text-[#fbf7f0]">
              Pertemuan kecil yang membuat kedai terasa{' '}
              <em className="font-normal italic text-[#e08b65]">lebih dekat.</em>
            </h1>
          </Reveal>

          <Reveal variant="up" delay={120}>
            <p className="border-t border-[#f3ece0]/15 pt-6 text-sm leading-7 text-[#f3ece0]/72 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
              Dari panggung akustik sore sampai sesi seduh bareng komunitas kopi Garut. Simpan jadwal yang ingin kamu datangi bersama teman.
            </p>
          </Reveal>
        </div>
      </section>

      <section className="section-space bg-[#f3ece0]">
        <div className="editorial-container">
          <div
            className="flex flex-wrap items-center gap-3 border-b border-[#d3c3ad] pb-6"
            role="tablist"
            aria-label="Filter jadwal event"
          >
            <button
              type="button"
              role="tab"
              aria-selected={scope === 'upcoming'}
              onClick={() => setScope('upcoming')}
              className={`inline-flex min-h-11 items-center gap-2.5 border px-5 text-[0.7rem] font-bold uppercase tracking-[0.14em] transition-all duration-300 ease-[var(--ease-out-quart)] active:scale-[0.97] ${
                scope === 'upcoming'
                  ? 'border-[#1a110c] bg-[#1a110c] text-[#fbf7f0] shadow-[0_8px_20px_rgba(26,17,12,0.14)]'
                  : 'border-[#d3c3ad] bg-[#fbf7f0] text-[#594d44] hover:-translate-y-0.5 hover:border-[#1a110c] hover:text-[#1a110c]'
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
              className={`inline-flex min-h-11 items-center gap-2.5 border px-5 text-[0.7rem] font-bold uppercase tracking-[0.14em] transition-all duration-300 ease-[var(--ease-out-quart)] active:scale-[0.97] ${
                scope === 'past'
                  ? 'border-[#1a110c] bg-[#1a110c] text-[#fbf7f0] shadow-[0_8px_20px_rgba(26,17,12,0.14)]'
                  : 'border-[#d3c3ad] bg-[#fbf7f0] text-[#594d44] hover:-translate-y-0.5 hover:border-[#1a110c] hover:text-[#1a110c]'
              }`}
            >
              <History className="h-4 w-4" aria-hidden="true" />
              Sudah berlalu
            </button>
          </div>

          <div className="mt-14">
            {error ? (
              <ErrorMessage message={error} onRetry={fetchEvents} />
            ) : loading ? (
              <div className="grid gap-6 md:grid-cols-3">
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
              <div key={scope} className="grid gap-12">
                <div className="card-cascade">
                  <EventCard event={events[0]} featured />
                </div>
                {events.length > 1 && (
                  <div className="grid gap-8 md:grid-cols-2">
                    {events.slice(1).map((event, idx) => (
                      <div
                        key={event.id}
                        className="card-cascade"
                        style={{ '--stagger-delay': `${(idx + 1) * 70}ms` }}
                      >
                        <EventCard event={event} />
                      </div>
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
