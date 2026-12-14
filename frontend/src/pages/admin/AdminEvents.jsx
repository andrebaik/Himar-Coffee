import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Search, Edit2, Trash2, CheckCircle2, FileText, X } from 'lucide-react';
import client, { normalizeError } from '../../api/client.js';
import AdminLayout from '../../features/admin/AdminLayout.jsx';
import AdminDialog from '../../features/admin/AdminDialog.jsx';
import EventFormModal from '../../features/admin/EventFormModal.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import ErrorMessage from '../../components/ErrorMessage.jsx';
import HimarEmblem from '../../components/fx/HimarEmblem.jsx';
import { formatTanggal } from '../../lib/format.js';
import { getEventImage } from '../../lib/media.js';
import toast from 'react-hot-toast';

function EventThumb({ event }) {
  const img = getEventImage(event);
  return (
    <div className="flex h-14 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-line bg-roast">
      {img ? (
        <img
          src={img}
          alt=""
          width={80}
          height={56}
          className="h-full w-full object-cover"
          loading="lazy"
        />
      ) : (
        <HimarEmblem title="" className="h-7 w-auto text-sand/25" />
      )}
    </div>
  );
}

export default function AdminEvents() {
  const [events, setEvents] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [deletingEvent, setDeletingEvent] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await client.get('/admin/events');
      setEvents(res.data.data || []);
    } catch (err) {
      const msg = normalizeError(err).message || 'Gagal memuat daftar event';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = 'Jadwal event | Himar';
    fetchEvents();
  }, [fetchEvents]);

  const handleDelete = async () => {
    if (!deletingEvent || isDeleting) return;
    setIsDeleting(true);
    try {
      await client.delete(`/admin/events/${deletingEvent.id}`);
      toast.success(`Event "${deletingEvent.title}" berhasil dihapus`);
      setDeletingEvent(null);
      fetchEvents();
    } catch (err) {
      toast.error(normalizeError(err).message || 'Gagal menghapus event');
    } finally {
      setIsDeleting(false);
    }
  };

  const filteredEvents = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return events;
    return events.filter((event) =>
      `${event.title} ${event.location || ''}`.toLowerCase().includes(q)
    );
  }, [events, search]);

  const publishedCount = useMemo(
    () => events.filter((e) => e.is_published).length,
    [events]
  );

  const hasFilter = Boolean(search.trim());
  const openCreate = () => {
    setEditingEvent(null);
    setIsModalOpen(true);
  };
  const openEdit = (event) => {
    setEditingEvent(event);
    setIsModalOpen(true);
  };

  return (
    <AdminLayout
      title="Jadwal event"
      description="Publikasikan kegiatan live music, nobar, dan acara komunitas yang tampil di halaman event."
      meta={
        !loading &&
        !error && (
          <>
            <span className="tabular-nums">{events.length} event tersimpan</span>
            <span className="tabular-nums text-facet">{publishedCount} terbit</span>
          </>
        )
      }
      actions={
        <button type="button" onClick={openCreate} className="btn-sand min-h-11 px-5 text-sm">
          <Plus className="h-4 w-4" aria-hidden="true" />
          Tambah event
        </button>
      }
    >
      <div className="space-y-6">
        <div className="relative max-w-md">
          <label htmlFor="admin-event-search" className="sr-only">
            Cari jadwal event
          </label>
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-husk"
            aria-hidden="true"
          />
          <input
            id="admin-event-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari judul atau lokasi event"
            className="min-h-12 w-full rounded-full border border-line-strong bg-crema pl-11 pr-11 text-base text-foam placeholder:text-husk/80 transition-colors focus:border-sand sm:text-sm [&::-webkit-search-cancel-button]:hidden"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-0.5 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-husk transition hover:text-sand"
              aria-label="Hapus pencarian event"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {error && !loading ? (
          <ErrorMessage tone="night" message={error} onRetry={fetchEvents} />
        ) : loading ? (
          <div
            className="space-y-3 rounded-[var(--radius-card)] border border-line bg-crema p-5"
            aria-busy="true"
          >
            <span className="sr-only">Memuat jadwal event...</span>
            {[1, 2, 3].map((idx) => (
              <div key={idx} className="skeleton-night h-16 rounded-2xl" />
            ))}
          </div>
        ) : filteredEvents.length === 0 ? (
          <EmptyState
            title={hasFilter ? 'Event tidak ditemukan' : 'Belum ada jadwal event'}
            description={
              hasFilter
                ? 'Tidak ada event yang cocok dengan kata kunci pencarian.'
                : 'Tambahkan jadwal event baru supaya pengunjung bisa melihat kegiatan kedai.'
            }
            action={
              hasFilter ? (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="btn-ghost min-h-11 px-5 text-sm"
                >
                  Tampilkan semua event
                </button>
              ) : (
                <button type="button" onClick={openCreate} className="btn-sand min-h-11 px-5 text-sm">
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Tambah event
                </button>
              )
            }
          />
        ) : (
          <>
            <div className="hidden overflow-hidden rounded-[var(--radius-card)] border border-line bg-crema md:block">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead className="border-b border-line bg-crema-high/55 text-xs font-semibold text-husk">
                    <tr>
                      <th className="px-5 py-4">Event</th>
                      <th className="px-5 py-4">Waktu</th>
                      <th className="px-5 py-4">Lokasi</th>
                      <th className="px-5 py-4">Status</th>
                      <th className="px-5 py-4 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {filteredEvents.map((event) => (
                      <tr key={event.id} className="align-middle transition-colors hover:bg-roast/55">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-4">
                            <EventThumb event={event} />
                            <div className="min-w-0">
                              <p className="font-semibold text-foam">{event.title}</p>
                              <p className="mt-1 line-clamp-1 max-w-md text-xs text-husk">
                                {event.description || 'Tanpa deskripsi'}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 tabular-nums text-sand">
                          {formatTanggal(event.event_date)}
                        </td>
                        <td className="px-5 py-4 text-husk">{event.location || 'Belum diisi'}</td>
                        <td className="px-5 py-4">
                          {event.is_published ? (
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-facet/35 bg-facet/15 px-3 py-1 text-xs font-semibold text-facet">
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                              Terbit
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-line-strong bg-roast px-3 py-1 text-xs font-semibold text-husk">
                              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                              Draft
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => openEdit(event)}
                              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line-strong text-foam transition hover:border-sand hover:text-sand"
                              aria-label={`Ubah ${event.title}`}
                            >
                              <Edit2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingEvent(event)}
                              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line-strong text-husk transition hover:border-sand hover:text-sand"
                              aria-label={`Hapus ${event.title}`}
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="space-y-3 md:hidden">
              {filteredEvents.map((event) => (
                <article
                  key={event.id}
                  className="rounded-[var(--radius-card)] border border-line bg-crema p-4"
                >
                  <div className="flex gap-4">
                    <EventThumb event={event} />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-foam">{event.title}</p>
                      <p className="mt-1.5 text-xs tabular-nums text-sand">
                        {formatTanggal(event.event_date)}
                      </p>
                      <p className="mt-1 text-xs text-husk">
                        {event.location || 'Lokasi belum diisi'}
                      </p>
                      <span
                        className={`mt-2.5 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                          event.is_published
                            ? 'border-facet/35 bg-facet/15 text-facet'
                            : 'border-line-strong bg-roast text-husk'
                        }`}
                      >
                        {event.is_published ? 'Terbit' : 'Draft'}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-line pt-3">
                    <button
                      type="button"
                      onClick={() => openEdit(event)}
                      className="btn-ghost min-h-11 px-3 text-xs"
                    >
                      <Edit2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Ubah
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingEvent(event)}
                      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-line-strong px-3 text-xs font-semibold text-husk transition hover:border-sand hover:text-sand"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Hapus
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </div>

      <EventFormModal
        open={isModalOpen}
        event={editingEvent}
        onClose={() => {
          setIsModalOpen(false);
          setEditingEvent(null);
        }}
        onSuccess={fetchEvents}
      />

      <AdminDialog
        open={Boolean(deletingEvent)}
        onClose={() => setDeletingEvent(null)}
        title="Hapus event?"
        icon={Trash2}
        confirmLabel={isDeleting ? 'Menghapus...' : 'Ya, hapus'}
        busy={isDeleting}
        onConfirm={handleDelete}
      >
        {deletingEvent && (
          <p>
            Event <strong className="text-foam">{deletingEvent.title}</strong> akan dihapus dari
            daftar publik dan panel admin.
          </p>
        )}
      </AdminDialog>
    </AdminLayout>
  );
}
