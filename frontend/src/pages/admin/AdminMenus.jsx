import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Search, Edit2, Trash2, CheckCircle2, XCircle, X } from 'lucide-react';
import client, { normalizeError } from '../../api/client.js';
import AdminLayout from '../../features/admin/AdminLayout.jsx';
import AdminDialog from '../../features/admin/AdminDialog.jsx';
import MenuFormModal from '../../features/admin/MenuFormModal.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import ErrorMessage from '../../components/ErrorMessage.jsx';
import HimarEmblem from '../../components/fx/HimarEmblem.jsx';
import { sortCategories } from '../../lib/categories.js';
import { formatRupiah } from '../../lib/format.js';
import { getMenuImage } from '../../lib/media.js';
import toast from 'react-hot-toast';

function MenuThumb({ menu, size = 'sm' }) {
  const img = getMenuImage(menu);
  const dim = size === 'md' ? 'h-16 w-16' : 'h-14 w-14';
  const px = size === 'md' ? 64 : 56;
  return (
    <div
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-line bg-roast ${dim}`}
    >
      {img ? (
        <img
          src={img}
          alt=""
          width={px}
          height={px}
          className="h-full w-full object-cover"
          loading="lazy"
        />
      ) : (
        <HimarEmblem title="" className="h-7 w-auto text-sand/25" />
      )}
    </div>
  );
}

export default function AdminMenus() {
  const [menus, setMenus] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMenu, setEditingMenu] = useState(null);
  const [deletingMenu, setDeletingMenu] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchMenus = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [menuRes, categoryRes] = await Promise.all([
        client.get('/menus'),
        client.get('/menus/categories'),
      ]);
      setMenus(menuRes.data.data || []);
      setCategories(sortCategories(categoryRes.data.data || []));
    } catch (err) {
      const msg = normalizeError(err).message || 'Gagal memuat data menu';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = 'Katalog menu | Himar';
    fetchMenus();
  }, [fetchMenus]);

  const handleDelete = async () => {
    if (!deletingMenu || isDeleting) return;
    setIsDeleting(true);
    try {
      await client.delete(`/admin/menus/${deletingMenu.id}`);
      toast.success(`Menu "${deletingMenu.name}" berhasil dihapus`);
      setDeletingMenu(null);
      fetchMenus();
    } catch (err) {
      toast.error(normalizeError(err).message || 'Gagal menghapus menu');
    } finally {
      setIsDeleting(false);
    }
  };

  const filteredMenus = useMemo(() => {
    const q = search.trim().toLowerCase();
    return menus.filter((menu) => {
      if (selectedCategory && menu.category !== selectedCategory) return false;
      if (!q) return true;
      return `${menu.name} ${menu.category}`.toLowerCase().includes(q);
    });
  }, [menus, search, selectedCategory]);

  const availableCount = useMemo(
    () => menus.filter((m) => m.is_available !== false).length,
    [menus]
  );

  const hasFilter = Boolean(search.trim() || selectedCategory);
  const openCreate = () => {
    setEditingMenu(null);
    setIsModalOpen(true);
  };
  const openEdit = (menu) => {
    setEditingMenu(menu);
    setIsModalOpen(true);
  };

  return (
    <AdminLayout
      title="Katalog menu"
      description="Atur daftar menu yang tampil di halaman pelanggan dan pilihan unggulan di beranda."
      meta={
        !loading &&
        !error && (
          <>
            <span className="tabular-nums">{menus.length} menu tersimpan</span>
            <span className="tabular-nums text-facet">{availableCount} tersedia</span>
          </>
        )
      }
      actions={
        <button type="button" onClick={openCreate} className="btn-sand min-h-11 px-5 text-sm">
          <Plus className="h-4 w-4" aria-hidden="true" />
          Tambah menu
        </button>
      }
    >
      <div className="space-y-6">
        <div className="space-y-4">
          <div className="relative max-w-md">
            <label htmlFor="admin-menu-search" className="sr-only">
              Cari katalog menu
            </label>
            <Search
              className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-husk"
              aria-hidden="true"
            />
            <input
              id="admin-menu-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari nama menu atau kategori"
              className="min-h-12 w-full rounded-full border border-line-strong bg-crema pl-11 pr-11 text-base text-foam placeholder:text-husk/80 transition-colors focus:border-sand sm:text-sm [&::-webkit-search-cancel-button]:hidden"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-0.5 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-husk transition hover:text-sand"
                aria-label="Hapus pencarian menu"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          {categories.length > 0 && (
            <div
              role="group"
              aria-label="Filter kategori menu"
              className="no-scrollbar flex flex-wrap gap-2"
            >
              {['', ...categories].map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat || 'all'}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedCategory(cat)}
                    className={`min-h-11 rounded-full border px-4 text-sm font-medium transition-colors ${
                      active
                        ? 'border-sand bg-sand font-semibold text-roast'
                        : 'border-line-strong bg-crema text-foam hover:border-sand/60 hover:text-sand'
                    }`}
                  >
                    {cat || 'Semua kategori'}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {error && !loading ? (
          <ErrorMessage tone="night" message={error} onRetry={fetchMenus} />
        ) : loading ? (
          <div
            className="space-y-3 rounded-[var(--radius-card)] border border-line bg-crema p-5"
            aria-busy="true"
          >
            <span className="sr-only">Memuat katalog menu...</span>
            {[1, 2, 3, 4, 5].map((idx) => (
              <div key={idx} className="skeleton-night h-16 rounded-2xl" />
            ))}
          </div>
        ) : filteredMenus.length === 0 ? (
          <EmptyState
            title={hasFilter ? 'Menu tidak ditemukan' : 'Belum ada menu tersimpan'}
            description={
              hasFilter
                ? 'Tidak ada menu yang cocok dengan kata kunci atau kategori yang dipilih.'
                : 'Tambahkan menu pertama untuk mulai mengisi katalog pelanggan.'
            }
            action={
              hasFilter ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setSelectedCategory('');
                  }}
                  className="btn-ghost min-h-11 px-5 text-sm"
                >
                  Tampilkan semua menu
                </button>
              ) : (
                <button type="button" onClick={openCreate} className="btn-sand min-h-11 px-5 text-sm">
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Tambah menu
                </button>
              )
            }
          />
        ) : (
          <>
            <div className="hidden overflow-hidden rounded-[var(--radius-card)] border border-line bg-crema md:block">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead className="border-b border-line bg-crema-high/55 text-xs font-semibold text-husk">
                    <tr>
                      <th className="px-5 py-4">Menu</th>
                      <th className="px-5 py-4">Kategori</th>
                      <th className="px-5 py-4">Harga</th>
                      <th className="px-5 py-4">Status</th>
                      <th className="px-5 py-4 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {filteredMenus.map((menu) => (
                      <tr key={menu.id} className="align-middle transition-colors hover:bg-roast/55">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-4">
                            <MenuThumb menu={menu} />
                            <div className="min-w-0">
                              <p className="font-semibold text-foam">{menu.name}</p>
                              {menu.is_featured && (
                                <span className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-sand">
                                  <span
                                    aria-hidden="true"
                                    className="h-1.5 w-1.5 rotate-45 bg-facet"
                                  />
                                  Unggulan di beranda
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4 text-husk">{menu.category}</td>
                        <td className="px-5 py-4 font-semibold tabular-nums text-sand">
                          {formatRupiah(menu.price)}
                        </td>
                        <td className="px-5 py-4">
                          {menu.is_available ? (
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-facet/35 bg-facet/15 px-3 py-1 text-xs font-semibold text-facet">
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                              Tersedia
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-sand/35 bg-sand/15 px-3 py-1 text-xs font-semibold text-sand">
                              <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                              Habis
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => openEdit(menu)}
                              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line-strong text-foam transition hover:border-sand hover:text-sand"
                              aria-label={`Ubah ${menu.name}`}
                            >
                              <Edit2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingMenu(menu)}
                              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line-strong text-husk transition hover:border-sand hover:text-sand"
                              aria-label={`Hapus ${menu.name}`}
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
              {filteredMenus.map((menu) => (
                <article
                  key={menu.id}
                  className="rounded-[var(--radius-card)] border border-line bg-crema p-4"
                >
                  <div className="flex gap-4">
                    <MenuThumb menu={menu} size="md" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-semibold text-foam">{menu.name}</p>
                          <p className="mt-0.5 text-xs text-husk">{menu.category}</p>
                        </div>
                        <p className="shrink-0 text-sm font-semibold tabular-nums text-sand">
                          {formatRupiah(menu.price)}
                        </p>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                            menu.is_available
                              ? 'border-facet/35 bg-facet/15 text-facet'
                              : 'border-sand/35 bg-sand/15 text-sand'
                          }`}
                        >
                          {menu.is_available ? 'Tersedia' : 'Habis'}
                        </span>
                        {menu.is_featured && (
                          <span className="text-xs font-medium text-sand">Unggulan</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-line pt-3">
                    <button
                      type="button"
                      onClick={() => openEdit(menu)}
                      className="btn-ghost min-h-11 px-3 text-xs"
                    >
                      <Edit2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Ubah
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingMenu(menu)}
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

      <MenuFormModal
        open={isModalOpen}
        menu={editingMenu}
        categories={categories}
        onClose={() => {
          setIsModalOpen(false);
          setEditingMenu(null);
        }}
        onSuccess={fetchMenus}
      />

      <AdminDialog
        open={Boolean(deletingMenu)}
        onClose={() => setDeletingMenu(null)}
        title="Hapus menu?"
        icon={Trash2}
        confirmLabel={isDeleting ? 'Menghapus...' : 'Ya, hapus'}
        busy={isDeleting}
        onConfirm={handleDelete}
      >
        {deletingMenu && (
          <p>
            Menu <strong className="text-foam">{deletingMenu.name}</strong> akan dihapus dari
            katalog. Tindakan ini tidak dapat dibatalkan.
          </p>
        )}
      </AdminDialog>
    </AdminLayout>
  );
}
