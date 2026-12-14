import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Search, Pencil, Trash2, X } from 'lucide-react';
import client, { normalizeError } from '../../api/client.js';
import AdminLayout from '../../features/admin/AdminLayout.jsx';
import AdminDialog from '../../features/admin/AdminDialog.jsx';
import EventFormModal from '../../features/admin/EventFormModal.jsx';
import ErrorMessage from '../../components/ErrorMessage.jsx';
import HimarEmblem from '../../components/fx/HimarEmblem.jsx';
import { getEventImage } from '../../lib/media.js';
import toast from 'react-hot-toast';

const WAKTU = new Intl.DateTimeFormat('id-ID', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Asia/Jakarta',
});
const formatWaktu = (iso) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '-' : WAKTU.format(d);
};

function EventThumb({ event }) {
  const img = getEventImage(event);
  return (
    <div className="flex h-10 w-14 shrink-0 items-center justify-center overflow-hidden rounded-md bg-roast">
      {img ? (
        <img src={img} alt="" width={56} height={40} className="h-full w-full object-cover" loading="lazy" />
      ) : (
        <HimarEmblem title="" className="h-5 w-auto text-sand/25" />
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

  const draftCount = useMemo(() => events.filter((e) => !e.is_published).length, [events]);

  const hasFilter = Boolean(search.trim());
  const openCreate = () => {
    setEditingEvent(null);
    setIsModalOpen(true);
  };
  const openEdit = (event) => {
    setEditingEvent(event);
    setIsModalOpen(true);
  };

  const nowMs = Date.now();

  return (
    <AdminLayout
      title="Jadwal event"
      meta={
        !loading &&
        !error && (
          <>
            <span className="tabular-nums">{events.length} event</span>
            {draftCount > 0 && <span className="tabular-nums">{draftCount} draft</span>}
          </>
        )
      }
      actions={
        <button type="button" onClick={openCreate} className="adm-btn-primary">
          <Plus className="h-4 w-4" aria-hidden="true" />
          Tambah event
        </button>
      }
    >
      <div className="space-y-3">
        <div className="relative md:w-64">
          <label htmlFor="admin-event-search" className="sr-only">
            Cari jadwal event
          </label>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-husk" aria-hidden="true" />
          <input
            id="admin-event-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari judul atau lokasi"
            className="adm-input pl-9 pr-9 [&::-webkit-search-cancel-button]:hidden"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-0 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center text-husk hover:text-foam"
              aria-label="Hapus pencarian event"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {error && !loading ? (
          <ErrorMessage tone="night" message={error} onRetry={fetchEvents} />
        ) : loading ? (
          <div className="space-y-px" aria-busy="true">
            <span className="sr-only">Memuat jadwal event...</span>
            {[1, 2, 3].map((idx) => (
              <div key={idx} className="skeleton-night h-14 rounded-sm" />
            ))}
          </div>
        ) : filteredEvents.length === 0 ? (
          <div className="border-y border-line py-14 text-center">
            <p className="font-semibold text-foam">{hasFilter ? 'Event tidak ditemukan' : 'Belum ada event'}</p>
            <p className="mt-1 text-sm text-husk">
              {hasFilter ? 'Ubah kata kunci pencarian.' : 'Event yang diterbitkan tampil di halaman event pelanggan.'}
            </p>
            {hasFilter ? (
              <button type="button" onClick={() => setSearch('')} className="adm-btn mt-4">
                Tampilkan semua event
              </button>
            ) : (
              <button type="button" onClick={openCreate} className="adm-btn mt-4">
                <Plus className="h-4 w-4" aria-hidden="true" />
                Tambah event
              </button>
            )}
          </div>
        ) : (
          <div className="adm-panel">
          <table className="adm-table">
            <thead>
              <tr>
                <th scope="col">Event</th>
                <th scope="col" className="hidden md:table-cell">
                  Waktu (WIB)
                </th>
                <th scope="col" className="hidden lg:table-cell">
                  Lokasi
                </th>
                <th scope="col" className="hidden sm:table-cell">
                  Status
                </th>
                <th scope="col">
                  <span className="sr-only">Aksi</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredEvents.map((event) => {
                const past = new Date(event.event_date).getTime() < nowMs;
                return (
                  <tr key={event.id}>
                    <td className="w-full max-w-0">
                      <div className="flex min-w-0 items-center gap-3">
                        <EventThumb event={event} />
                        <div className="min-w-0">
                          <p
                            data-event-name
                            className={`line-clamp-2 text-[0.9375rem] font-semibold ${past ? 'text-husk' : 'text-foam'}`}
                          >
                            {event.title}
                          </p>
                          <p className="truncate text-xs text-husk md:hidden">
                            {formatWaktu(event.event_date)}
                            {!event.is_published && <span className="sm:hidden"> · Draft</span>}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="hidden whitespace-nowrap tabular-nums md:table-cell">
                      <span className={past ? 'text-husk' : 'text-foam'}>{formatWaktu(event.event_date)}</span>
                      {past && <span className="block text-xs text-husk">Sudah lewat</span>}
                    </td>
                    <td className="hidden max-w-[12rem] truncate whitespace-nowrap text-husk lg:table-cell" title={event.location || undefined}>{event.location || '-'}</td>
                    <td className="hidden sm:table-cell">
                      <span className={`adm-badge ${event.is_published ? 'adm-badge-ready' : 'adm-badge-muted'}`}>
                        {event.is_published ? 'Terbit' : 'Draft'}
                      </span>
                    </td>
                    <td>
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => openEdit(event)}
                          className="adm-icon-btn text-husk hover:text-foam"
                          aria-label={`Ubah ${event.title}`}
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingEvent(event)}
                          className="adm-icon-btn text-husk hover:text-bara"
                          aria-label={`Hapus ${event.title}`}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>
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
        confirmLabel={isDeleting ? 'Menghapus...' : 'Ya, hapus'}
        busy={isDeleting}
        onConfirm={handleDelete}
      >
        {deletingEvent && (
          <p>
            Event <strong className="text-foam">{deletingEvent.title}</strong> akan dihapus dari halaman event dan
            panel admin.
          </p>
        )}
      </AdminDialog>
    </AdminLayout>
  );
}
