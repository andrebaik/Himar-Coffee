import React, { useEffect, useState } from 'react';
import { LayoutGroup, motion } from 'motion/react';
import client, { normalizeError } from '../api/client.js';
import EventCard from '../features/events/EventCard.jsx';
import { EventCardSkeleton } from '../components/Skeleton.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';

const SCOPES = [
  { key: 'upcoming', label: 'Akan datang' },
  { key: 'past', label: 'Sudah lewat' },
];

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope]);

  return (
    <div className="wrap pb-[var(--section-space)] pt-8 md:pt-14">
      <h1 className="display text-[clamp(3rem,9vw,6rem)]">Event</h1>
      <p className="mt-4 max-w-[46ch] text-husk">Live music, nobar, dan kumpul komunitas di Himar. Datang saja, ajak kawananmu.</p>

      <LayoutGroup id="event-scope">
        <div role="tablist" aria-label="Waktu event" className="mt-8 inline-flex rounded-full border border-line-strong p-1">
          {SCOPES.map((s) => {
            const active = scope === s.key;
            return (
              <button
                key={s.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setScope(s.key)}
                className={`relative min-h-10 rounded-full px-5 font-medium transition-colors duration-300 ${active ? 'text-roast' : 'text-foam/70 hover:text-sand'}`}
              >
                {active && (
                  <motion.span layoutId="event-scope-pill" className="absolute inset-0 rounded-full bg-sand" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />
                )}
                <span className="relative">{s.label}</span>
              </button>
            );
          })}
        </div>
      </LayoutGroup>

      <div className="mt-6 border-t border-line" role="tabpanel">
        {error ? (
          <div className="pt-8">
            <ErrorMessage tone="night" message={error} onRetry={fetchEvents} />
          </div>
        ) : loading ? (
          <>
            <EventCardSkeleton />
            <EventCardSkeleton />
          </>
        ) : events.length === 0 ? (
          <div className="pt-8">
            <EmptyState
              title={scope === 'upcoming' ? 'Belum ada event terjadwal' : 'Belum ada event sebelumnya'}
              description={
                scope === 'upcoming'
                  ? 'Jadwal baru muncul di sini begitu diumumkan. Sambil menunggu, mampir saja ke kedai.'
                  : 'Event yang sudah selesai akan tercatat di sini.'
              }
            />
          </div>
        ) : (
          <motion.div key={scope} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}>
            {events.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </motion.div>
        )}
      </div>
    </div>
  );
}
