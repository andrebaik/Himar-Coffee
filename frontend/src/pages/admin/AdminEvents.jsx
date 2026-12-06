import React, { useEffect, useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  Edit2,
  FileText,
  Loader2,
  Plus,
  Search,
  SearchX,
  Trash2,
} from 'lucide-react';
import client, { normalizeError } from '../../api/client.js';
import AdminLayout from '../../features/admin/AdminLayout.jsx';
import EventFormModal from '../../features/admin/EventFormModal.jsx';
import { formatTanggal } from '../../lib/format.js';
import { getEventImage } from '../../lib/media.js';
import toast from 'react-hot-toast';

export default function AdminEvents() {
  const [events, setEvents] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [deletingEvent, setDeletingEvent] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchEvents = async () => {
    setLoading(true);
    try {
      const res = await client.get('/admin/events');
      setEvents(res.data.data || []);
    } catch (err) {
      toast.error(normalizeError(err).message || 'Gagal memuat daftar event');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  const handleDelete = async () => {
    if (!deletingEvent) return;
    setIsDeleting(true);
    try {
      await client.delete(`/admin/events/${deletingEvent.id}`);
      toast.success(`Event “${deletingEvent.title}” berhasil dihapus`);
      setDeletingEvent(null);
      fetchEvents();
    } catch (err) {
      toast.error(normalizeError(err).message || 'Gagal menghapus event');
    } finally {
      setIsDeleting(false);
    }
  };

  const filteredEvents = events.filter((event) =>
    event.title.toLowerCase().includes(search.toLowerCase())
  );

  const publishedCount = events.filter((event) => event.is_published).length;
  const draftCount = events.length - publishedCount;

  const openCreate = () => {
    setEditingEvent(null);
    setIsModalOpen(true);
  };

  const openEdit = (event) => {
    setEditingEvent(event);
    setIsModalOpen(true);
  };

  return (
    <AdminLayout title="Jadwal event">
      <div className="space-y-6">
        <section className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="max-w-2xl text-sm leading-7 text-muted">
              Publikasikan kegiatan yang ingin pelanggan temukan di halaman event.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-medium text-espresso-soft">
                <CalendarDays className="h-3.5 w-3.5 text-terracotta" aria-hidden="true" />
                {events.length} event
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-sage/20 bg-sage/10 px-3 py-1.5 text-xs font-medium text-sage-dark">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                {publishedCount} terbit
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-cream-deep px-3 py-1.5 text-xs font-medium text-espresso-soft">
                <FileText className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                {draftCount} draft
              </span>
            </div>
          </div>

          <button type="button" onClick={openCreate} className="btn btn-primary w-full sm:w-auto">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Tambah event
          </button>
        </section>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-sm">
            <label htmlFor="admin-event-search" className="sr-only">
              Cari jadwal event
            </label>
            <Search
              className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-terracotta"
              aria-hidden="true"
            />
            <input
              id="admin-event-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari judul event…"
              className="input pl-11"
            />
          </div>
          {search && (
            <p className="text-xs text-muted">
              {filteredEvents.length} hasil untuk “{search}”
            </p>
          )}
        </div>

        <div className="card overflow-hidden">
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="border-b border-line bg-cream-deep/50 text-[0.63rem] font-semibold uppercase tracking-[0.12em] text-muted">
                <tr>
                  <th scope="col" className="px-5 py-4">Event</th>
                  <th scope="col" className="px-5 py-4">Waktu</th>
                  <th scope="col" className="px-5 py-4">Lokasi</th>
                  <th scope="col" className="px-5 py-4">Status</th>
                  <th scope="col" className="px-5 py-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/70">
                {loading ? (
                  <tr>
                    <td colSpan="5" className="px-5 py-16 text-center">
                      <span className="inline-flex flex-col items-center gap-3 text-sm text-muted">
                        <Loader2 className="h-6 w-6 animate-spin text-terracotta" aria-hidden="true" />
                        Memuat jadwal event…
                      </span>
                    </td>
                  </tr>
                ) : filteredEvents.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="px-5 py-16 text-center">
                      <span className="inline-flex flex-col items-center gap-3 text-sm text-muted">
                        <SearchX className="h-6 w-6 text-terracotta" aria-hidden="true" />
                        Tidak ada event yang sesuai.
                      </span>
                    </td>
                  </tr>
                ) : (
                  filteredEvents.map((event) => (
                    <tr key={event.id} className="align-middle transition hover:bg-cream/60">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-4">
                          <img
                            src={getEventImage(event) || '/logo-himar-mark.png'}
                            alt=""
                            className="h-14 w-20 rounded-2xl bg-cream-deep object-cover p-1.5"
                            loading="lazy"
                          />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-espresso">{event.title}</p>
                            <p className="mt-0.5 line-clamp-1 max-w-[16rem] text-xs text-muted">
                              {event.description || 'Tanpa deskripsi'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-terracotta">
                        {formatTanggal(event.event_date)}
                      </td>
                      <td className="px-5 py-4 text-muted">{event.location || 'Belum diisi'}</td>
                      <td className="px-5 py-4">
                        {event.is_published ? (
                          <span className="badge badge-sage">
                            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                            Terbit
                          </span>
                        ) : (
                          <span className="badge badge-cream">
                            <FileText className="h-3 w-3" aria-hidden="true" />
                            Draft
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => openEdit(event)}
                            className="icon-btn"
                            aria-label={`Ubah ${event.title}`}
                          >
                            <Edit2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingEvent(event)}
                            className="icon-btn hover:border-terracotta/40 hover:text-terracotta"
                            aria-label={`Hapus ${event.title}`}
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="divide-y divide-line/70 md:hidden">
            {loading ? (
              <div className="flex flex-col items-center gap-3 px-5 py-16 text-center text-sm text-muted">
                <Loader2 className="h-6 w-6 animate-spin text-terracotta" aria-hidden="true" />
                Memuat jadwal event…
              </div>
            ) : filteredEvents.length === 0 ? (
              <div className="flex flex-col items-center gap-3 px-5 py-16 text-center text-sm text-muted">
                <SearchX className="h-6 w-6 text-terracotta" aria-hidden="true" />
                Tidak ada event yang sesuai.
              </div>
            ) : (
              filteredEvents.map((event) => (
                <article key={event.id} className="flex gap-4 p-4 sm:p-5">
                  <img
                    src={getEventImage(event) || '/logo-himar-mark.png'}
                    alt=""
                    className="h-16 w-20 shrink-0 rounded-2xl bg-cream-deep object-cover p-1.5"
                    loading="lazy"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-espresso">{event.title}</p>
                    <p className="mt-1 text-xs text-terracotta">{formatTanggal(event.event_date)}</p>
                    <p className="mt-0.5 truncate text-xs text-muted">
                      {event.location || 'Lokasi belum diisi'}
                    </p>
                    <div className="mt-2">
                      {event.is_published ? (
                        <span className="badge badge-sage">Terbit</span>
                      ) : (
                        <span className="badge badge-cream">Draft</span>
                      )}
                    </div>
                    <div className="mt-3 flex gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(event)}
                        className="btn btn-outline flex-1"
                        aria-label={`Ubah ${event.title}`}
                      >
                        <Edit2 className="h-4 w-4" aria-hidden="true" />
                        Ubah
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingEvent(event)}
                        className="btn flex-1 border-terracotta/20 bg-terracotta/5 text-terracotta-dark hover:bg-terracotta/10"
                        aria-label={`Hapus ${event.title}`}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                        Hapus
                      </button>
                    </div>
                  </div>
                </article>
              ))
            )}
          </div>
        </div>
      </div>

      {isModalOpen && (
        <EventFormModal
          event={editingEvent}
          onClose={() => {
            setIsModalOpen(false);
            setEditingEvent(null);
          }}
          onSuccess={fetchEvents}
        />
      )}

      {deletingEvent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-espresso/55 p-4 backdrop-blur-sm"
          role="presentation"
        >
          <div
            className="w-full max-w-md rounded-[1.75rem] border border-line bg-surface p-6 shadow-lift md:p-8 fade-up"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-event-title"
          >
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-terracotta/10">
              <Trash2 className="h-6 w-6 text-terracotta" aria-hidden="true" />
            </span>
            <h2
              id="delete-event-title"
              className="mt-5 font-display text-3xl leading-none text-espresso"
            >
              Hapus event?
            </h2>
            <p className="mt-4 text-sm leading-7 text-muted">
              Event “{deletingEvent.title}” akan dihapus dari daftar publik dan panel admin.
            </p>
            <div className="mt-7 flex gap-3">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeletingEvent(null)}
                className="btn btn-outline flex-1"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleDelete}
                className="btn btn-primary flex-1"
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Menghapus…
                  </>
                ) : (
                  'Ya, hapus'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
