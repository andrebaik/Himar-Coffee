import React, { useEffect, useRef, useState } from 'react';
import { Clock3, History } from 'lucide-react';
import client, { normalizeError } from '../api/client.js';
import { EventCardSkeleton } from '../components/Skeleton.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';
import CraftEventListItem from '../craft/components/CraftEventListItem.jsx';
import { useCraftPlugins } from '../craft/useCraftPlugins.js';

export default function Events() {
  const [scope, setScope] = useState('upcoming');
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const listScopeRef = useRef(null);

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

  useCraftPlugins(`events:${scope}:${events.length}`, {
    ready: !loading,
    scopeRef: listScopeRef,
  });

  return (
    <div data-elementor-type="wp-page" data-elementor-id="3359" className="elementor custom-css-style">
      {/* Craft Parallax Dark Hero */}
      <section
        className="craft-page-hero is-events-hero themegoods-parallax elementor-section elementor-top-section elementor-element"
        data-element_type="section"
      >
        <div className="craft-page-hero-overlay" aria-hidden="true" />
        <div className="craft-page-hero-inner">
          <div className="craft-page-hero-meta">
            <span>Agenda &amp; Komunitas · Garut</span>
            <span className="craft-page-hero-meta-accent">Jl. Patriot No. 12 · Tarogong Kidul</span>
          </div>

          <div className="craft-page-hero-grid">
            <div className="smoove" data-minwidth="769" data-offset="15%">
              <span className="craft-script-kicker">Agenda Himar</span>
              <h1 className="craft-page-hero-title">
                Pertemuan kecil yang membuat kedai terasa lebih dekat.
              </h1>
            </div>

            <div className="craft-page-hero-aside smoove" data-minwidth="769" data-offset="15%">
              <p className="craft-page-hero-desc">
                Dari panggung akustik sore sampai sesi seduh bareng komunitas kopi Garut. Simpan jadwal yang ingin kamu datangi bersama teman.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Blog List + Timeline (blog-list.html) */}
      <section className="craft-events-main" ref={listScopeRef}>
        <div className="craft-home-container">
          <div
            className="craft-events-tabs"
            role="tablist"
            aria-label="Filter jadwal event"
          >
            <button
              type="button"
              role="tab"
              aria-selected={scope === 'upcoming'}
              onClick={() => setScope('upcoming')}
              className={`craft-category-pill ${scope === 'upcoming' ? 'is-active active' : ''}`}
            >
              <Clock3 className="mr-2 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Mendatang</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={scope === 'past'}
              onClick={() => setScope('past')}
              className={`craft-category-pill ${scope === 'past' ? 'is-active active' : ''}`}
            >
              <History className="mr-2 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Sudah berlalu</span>
            </button>
          </div>

          <div className="mt-10">
            {error ? (
              <ErrorMessage message={error} onRetry={fetchEvents} />
            ) : loading ? (
              <div className="grid gap-7">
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
              <div
                key={scope}
                className="elementor-element elementor-widget elementor-widget-craftcoffee-blog-posts"
                data-element_type="widget"
                data-widget_type="craftcoffee-blog-posts.default"
              >
                <div className="elementor-widget-container">
                  <div className="blog-post-content-wrapper layout-list craft-timeline-list">
                    {events.map((event, idx) => (
                      <div key={event.id} className="craft-timeline-entry">
                        <span className="craft-timeline-marker" aria-hidden="true">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <CraftEventListItem event={event} showArchiveLink={false} />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
