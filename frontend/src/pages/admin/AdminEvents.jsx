import React, { useEffect, useState } from 'react';
import { Plus, Search, Edit2, Trash2, CheckCircle2, FileText } from 'lucide-react';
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

  useEffect(() => { fetchEvents(); }, []);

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

  const filteredEvents = events.filter((event) => event.title.toLowerCase().includes(search.toLowerCase()));

  return (
    <AdminLayout title="Jadwal event">
      <div className="space-y-8">
        <div className="flex flex-col gap-5 border-b border-line-strong pb-6 lg:flex-row lg:items-end lg:justify-between">
          <div><p className="text-sm leading-7 text-husk">Publikasikan kegiatan yang ingin pelanggan temukan di halaman event.</p><p className="mt-2 text-xs text-husk">{events.length} event tersimpan</p></div>
          <button type="button" onClick={() => { setEditingEvent(null); setIsModalOpen(true); }} className="inline-flex min-h-12 items-center justify-center gap-2 bg-sand px-5 text-xs font-bold text-roast transition hover:bg-foam"><Plus className="h-4 w-4" aria-hidden="true" />Tambah event</button>
        </div>

        <div className="relative max-w-md"><label htmlFor="admin-event-search" className="mb-2 block text-xs font-bold text-foam">Cari jadwal</label><Search className="pointer-events-none absolute bottom-3.5 left-0 h-4 w-4 text-sand" aria-hidden="true" /><input id="admin-event-search" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Judul event" className="min-h-12 w-full border-b border-sand bg-transparent pl-7 text-sm placeholder:text-husk/70 focus:border-sand focus:outline-none" /></div>

        <div className="overflow-hidden border-y border-line-strong bg-crema">
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[800px] text-left text-sm">
              <thead className="border-b border-line-strong bg-crema-high text-xs font-bold text-husk"><tr><th className="px-5 py-4">Event</th><th className="px-5 py-4">Waktu</th><th className="px-5 py-4">Lokasi</th><th className="px-5 py-4">Status</th><th className="px-5 py-4 text-right">Aksi</th></tr></thead>
              <tbody className="divide-y divide-line-strong">
                {loading ? <tr><td colSpan="5" className="px-5 py-16 text-center text-sm text-husk">Memuat jadwal event.</td></tr> : filteredEvents.length === 0 ? <tr><td colSpan="5" className="px-5 py-16 text-center text-sm text-husk">Tidak ada event yang sesuai.</td></tr> : filteredEvents.map((event) => (
                  <tr key={event.id} className="transition hover:bg-roast"><td className="px-5 py-4"><div className="flex items-center gap-4"><img src={getEventImage(event) || '/favicon.svg'} alt="" className="h-14 w-20 bg-crema-high object-cover p-2" loading="lazy" /><div><p className="font-semibold text-foam">{event.title}</p><p className="mt-1 text-xs text-husk">{event.description || 'Tanpa deskripsi'}</p></div></div></td><td className="px-5 py-4 whitespace-nowrap text-sand">{formatTanggal(event.event_date)}</td><td className="px-5 py-4 text-husk">{event.location || 'Belum diisi'}</td><td className="px-5 py-4">{event.is_published ? <span className="inline-flex items-center gap-2 text-xs font-semibold text-facet"><CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Terbit</span> : <span className="inline-flex items-center gap-2 text-xs font-semibold text-husk"><FileText className="h-4 w-4" aria-hidden="true" /> Draft</span>}</td><td className="px-5 py-4"><div className="flex justify-end gap-2"><button type="button" onClick={() => { setEditingEvent(event); setIsModalOpen(true); }} className="inline-flex min-h-11 min-w-11 items-center justify-center border border-line-strong text-foam transition hover:border-sand hover:text-sand" aria-label={`Ubah ${event.title}`}><Edit2 className="h-4 w-4" aria-hidden="true" /></button><button type="button" onClick={() => setDeletingEvent(event)} className="inline-flex min-h-11 min-w-11 items-center justify-center border border-line-strong text-husk transition hover:border-sand hover:text-sand" aria-label={`Hapus ${event.title}`}><Trash2 className="h-4 w-4" aria-hidden="true" /></button></div></td></tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="divide-y divide-line-strong md:hidden">
            {loading ? <p className="px-5 py-16 text-center text-sm text-husk">Memuat jadwal event.</p> : filteredEvents.length === 0 ? <p className="px-5 py-16 text-center text-sm text-husk">Tidak ada event yang sesuai.</p> : filteredEvents.map((event) => (
              <article key={event.id} className="flex gap-4 p-4"><img src={getEventImage(event) || '/favicon.svg'} alt="" className="h-16 w-20 shrink-0 bg-crema-high object-cover p-2" loading="lazy" /><div className="min-w-0 flex-1"><p className="font-semibold text-foam">{event.title}</p><p className="mt-2 text-xs text-sand">{formatTanggal(event.event_date)}</p><p className="mt-1 text-xs text-husk">{event.location || 'Lokasi belum diisi'}</p><div className="mt-3 flex gap-2"><button type="button" onClick={() => { setEditingEvent(event); setIsModalOpen(true); }} className="inline-flex min-h-11 items-center gap-2 border border-line-strong px-3 text-xs font-semibold"><Edit2 className="h-4 w-4" aria-hidden="true" /> Ubah</button><button type="button" onClick={() => setDeletingEvent(event)} className="inline-flex min-h-11 items-center gap-2 border border-line-strong px-3 text-xs font-semibold text-sand"><Trash2 className="h-4 w-4" aria-hidden="true" /> Hapus</button></div></div></article>
            ))}
          </div>
        </div>

        {isModalOpen && <EventFormModal event={editingEvent} onClose={() => { setIsModalOpen(false); setEditingEvent(null); }} onSuccess={fetchEvents} />}

        {deletingEvent && <div className="fixed inset-0 z-50 flex items-center justify-center bg-roast-deep/65 p-4"><div className="w-full max-w-md border border-line-strong bg-crema p-6 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.6)] md:p-8"><Trash2 className="h-7 w-7 text-sand" aria-hidden="true" /><h2 className="mt-5 text-3xl leading-none">Hapus event?</h2><p className="mt-4 text-sm leading-7 text-husk">Event “{deletingEvent.title}” akan dihapus dari daftar publik dan panel admin.</p><div className="mt-7 flex gap-3"><button type="button" disabled={isDeleting} onClick={() => setDeletingEvent(null)} className="inline-flex min-h-12 flex-1 items-center justify-center border border-line-strong text-xs font-bold">Batal</button><button type="button" disabled={isDeleting} onClick={handleDelete} className="inline-flex min-h-12 flex-1 items-center justify-center bg-sand text-xs font-bold text-roast transition hover:bg-foam disabled:opacity-50">{isDeleting ? 'Menghapus' : 'Ya, hapus'}</button></div></div></div>}
      </div>
    </AdminLayout>
  );
}
