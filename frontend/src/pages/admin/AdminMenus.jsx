import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Coffee,
  Edit2,
  Loader2,
  Plus,
  Search,
  SearchX,
  Star,
  Trash2,
  XCircle,
} from 'lucide-react';
import client, { normalizeError } from '../../api/client.js';
import AdminLayout from '../../features/admin/AdminLayout.jsx';
import MenuFormModal from '../../features/admin/MenuFormModal.jsx';
import { formatRupiah } from '../../lib/format.js';
import { getMenuImage } from '../../lib/media.js';
import toast from 'react-hot-toast';

export default function AdminMenus() {
  const [menus, setMenus] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMenu, setEditingMenu] = useState(null);
  const [deletingMenu, setDeletingMenu] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchMenus = async () => {
    setLoading(true);
    try {
      const [menuRes, categoryRes] = await Promise.all([
        client.get('/menus'),
        client.get('/menus/categories'),
      ]);
      setMenus(menuRes.data.data || []);
      setCategories(categoryRes.data.data || []);
    } catch (err) {
      toast.error(normalizeError(err).message || 'Gagal memuat data menu');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMenus();
  }, []);

  const handleDelete = async () => {
    if (!deletingMenu) return;
    setIsDeleting(true);
    try {
      await client.delete(`/admin/menus/${deletingMenu.id}`);
      toast.success(`Menu “${deletingMenu.name}” berhasil dihapus`);
      setDeletingMenu(null);
      fetchMenus();
    } catch (err) {
      toast.error(normalizeError(err).message || 'Gagal menghapus menu');
    } finally {
      setIsDeleting(false);
    }
  };

  const filteredMenus = menus.filter((menu) =>
    `${menu.name} ${menu.category}`.toLowerCase().includes(search.toLowerCase())
  );

  const availableCount = menus.filter((menu) => menu.is_available !== false).length;
  const featuredCount = menus.filter((menu) => menu.is_featured).length;

  const openCreate = () => {
    setEditingMenu(null);
    setIsModalOpen(true);
  };

  const openEdit = (menu) => {
    setEditingMenu(menu);
    setIsModalOpen(true);
  };

  return (
    <AdminLayout title="Katalog menu">
      <div className="space-y-6">
        <section className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="max-w-2xl text-sm leading-7 text-muted">
              Atur menu yang tampil di katalog pelanggan dan pilihan unggulan di beranda.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-medium text-espresso-soft">
                <Coffee className="h-3.5 w-3.5 text-terracotta" aria-hidden="true" />
                {menus.length} menu
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-sage/20 bg-sage/10 px-3 py-1.5 text-xs font-medium text-sage-dark">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                {availableCount} tersedia
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-terracotta/15 bg-terracotta/10 px-3 py-1.5 text-xs font-medium text-terracotta-dark">
                <Star className="h-3.5 w-3.5" aria-hidden="true" />
                {featuredCount} unggulan
              </span>
            </div>
          </div>

          <button type="button" onClick={openCreate} className="btn btn-primary w-full sm:w-auto">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Tambah menu
          </button>
        </section>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-sm">
            <label htmlFor="admin-menu-search" className="sr-only">
              Cari katalog menu
            </label>
            <Search
              className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-terracotta"
              aria-hidden="true"
            />
            <input
              id="admin-menu-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari nama menu atau kategori…"
              className="input pl-11"
            />
          </div>
          {search && (
            <p className="text-xs text-muted">
              {filteredMenus.length} hasil untuk “{search}”
            </p>
          )}
        </div>

        <div className="card overflow-hidden">
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-line bg-cream-deep/50 text-[0.63rem] font-semibold uppercase tracking-[0.12em] text-muted">
                <tr>
                  <th scope="col" className="px-5 py-4">Menu</th>
                  <th scope="col" className="px-5 py-4">Kategori</th>
                  <th scope="col" className="px-5 py-4">Harga</th>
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
                        Memuat katalog menu…
                      </span>
                    </td>
                  </tr>
                ) : filteredMenus.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="px-5 py-16 text-center">
                      <span className="inline-flex flex-col items-center gap-3 text-sm text-muted">
                        <SearchX className="h-6 w-6 text-terracotta" aria-hidden="true" />
                        Tidak ada menu yang sesuai.
                      </span>
                    </td>
                  </tr>
                ) : (
                  filteredMenus.map((menu) => (
                    <tr key={menu.id} className="align-middle transition hover:bg-cream/60">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-4">
                          <img
                            src={getMenuImage(menu) || '/logo-himar-mark.png'}
                            alt=""
                            className="h-14 w-14 rounded-2xl bg-cream-deep object-cover p-1.5"
                            loading="lazy"
                          />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-espresso">{menu.name}</p>
                            <div className="mt-1 flex flex-wrap items-center gap-1.5">
                              {menu.is_featured && (
                                <span className="badge badge-accent">Unggulan</span>
                              )}
                              {menu.category === 'Signature Coffee' && (
                                <span className="badge badge-cream">Signature</span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-muted">{menu.category}</td>
                      <td className="whitespace-nowrap px-5 py-4 font-semibold text-terracotta">
                        {formatRupiah(menu.price)}
                      </td>
                      <td className="px-5 py-4">
                        {menu.is_available !== false ? (
                          <span className="badge badge-sage">
                            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                            Tersedia
                          </span>
                        ) : (
                          <span className="badge bg-terracotta/10 text-terracotta-dark">
                            <XCircle className="h-3 w-3" aria-hidden="true" />
                            Habis
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => openEdit(menu)}
                            className="icon-btn"
                            aria-label={`Ubah ${menu.name}`}
                          >
                            <Edit2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingMenu(menu)}
                            className="icon-btn hover:border-terracotta/40 hover:text-terracotta"
                            aria-label={`Hapus ${menu.name}`}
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
                Memuat katalog menu…
              </div>
            ) : filteredMenus.length === 0 ? (
              <div className="flex flex-col items-center gap-3 px-5 py-16 text-center text-sm text-muted">
                <SearchX className="h-6 w-6 text-terracotta" aria-hidden="true" />
                Tidak ada menu yang sesuai.
              </div>
            ) : (
              filteredMenus.map((menu) => (
                <article key={menu.id} className="flex gap-4 p-4 sm:p-5">
                  <img
                    src={getMenuImage(menu) || '/logo-himar-mark.png'}
                    alt=""
                    className="h-16 w-16 shrink-0 rounded-2xl bg-cream-deep object-cover p-1.5"
                    loading="lazy"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-espresso">{menu.name}</p>
                        <p className="mt-0.5 text-xs text-muted">{menu.category}</p>
                      </div>
                      <p className="shrink-0 text-sm font-semibold text-terracotta">
                        {formatRupiah(menu.price)}
                      </p>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      {menu.is_available !== false ? (
                        <span className="badge badge-sage">Tersedia</span>
                      ) : (
                        <span className="badge bg-terracotta/10 text-terracotta-dark">Habis</span>
                      )}
                      {menu.is_featured && <span className="badge badge-accent">Unggulan</span>}
                    </div>
                    <div className="mt-3 flex gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(menu)}
                        className="btn btn-outline flex-1"
                        aria-label={`Ubah ${menu.name}`}
                      >
                        <Edit2 className="h-4 w-4" aria-hidden="true" />
                        Ubah
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingMenu(menu)}
                        className="btn flex-1 border-terracotta/20 bg-terracotta/5 text-terracotta-dark hover:bg-terracotta/10"
                        aria-label={`Hapus ${menu.name}`}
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
        <MenuFormModal
          menu={editingMenu}
          categories={categories}
          onClose={() => {
            setIsModalOpen(false);
            setEditingMenu(null);
          }}
          onSuccess={fetchMenus}
        />
      )}

      {deletingMenu && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-espresso/55 p-4 backdrop-blur-sm"
          role="presentation"
        >
          <div
            className="w-full max-w-md rounded-[1.75rem] border border-line bg-surface p-6 shadow-lift md:p-8 fade-up"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-menu-title"
          >
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-terracotta/10">
              <Trash2 className="h-6 w-6 text-terracotta" aria-hidden="true" />
            </span>
            <h2 id="delete-menu-title" className="mt-5 font-display text-3xl leading-none text-espresso">
              Hapus menu?
            </h2>
            <p className="mt-4 text-sm leading-7 text-muted">
              Menu “{deletingMenu.name}” akan dihapus dari katalog. Tindakan ini tidak dapat
              dibatalkan.
            </p>
            <div className="mt-7 flex gap-3">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeletingMenu(null)}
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
