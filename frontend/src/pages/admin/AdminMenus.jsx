import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Search, Pencil, Trash2, X } from 'lucide-react';
import client, { normalizeError } from '../../api/client.js';
import AdminLayout from '../../features/admin/AdminLayout.jsx';
import AdminDialog from '../../features/admin/AdminDialog.jsx';
import MenuFormModal from '../../features/admin/MenuFormModal.jsx';
import ErrorMessage from '../../components/ErrorMessage.jsx';
import HimarEmblem from '../../components/fx/HimarEmblem.jsx';
import { sortCategories } from '../../lib/categories.js';
import { formatRupiah } from '../../lib/format.js';
import { getMenuImage } from '../../lib/media.js';
import toast from 'react-hot-toast';

function MenuThumb({ menu }) {
  const img = getMenuImage(menu);
  return (
    <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-md bg-roast">
      {img ? (
        <img src={img} alt="" width={40} height={40} className="h-full w-full object-cover" loading="lazy" />
      ) : (
        <HimarEmblem title="" className="h-5 w-auto text-sand/25" />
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

  const soldOutCount = useMemo(() => menus.filter((m) => m.is_available === false).length, [menus]);

  const hasFilter = Boolean(search.trim() || selectedCategory);
  const openCreate = () => {
    setEditingMenu(null);
    setIsModalOpen(true);
  };
  const openEdit = (menu) => {
    setEditingMenu(menu);
    setIsModalOpen(true);
  };

  const resetFilters = () => {
    setSearch('');
    setSelectedCategory('');
  };

  return (
    <AdminLayout
      title="Katalog menu"
      meta={
        !loading &&
        !error && (
          <>
            <span className="tabular-nums">{menus.length} menu</span>
            {soldOutCount > 0 && <span className="tabular-nums text-bara">{soldOutCount} habis</span>}
          </>
        )
      }
      actions={
        <button type="button" onClick={openCreate} className="adm-btn-primary">
          <Plus className="h-4 w-4" aria-hidden="true" />
          Tambah menu
        </button>
      }
    >
      <div className="space-y-3">
        <div className="flex flex-col gap-2 md:flex-row md:items-center">
          <div className="relative md:w-64 md:shrink-0">
            <label htmlFor="admin-menu-search" className="sr-only">
              Cari katalog menu
            </label>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-husk" aria-hidden="true" />
            <input
              id="admin-menu-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari menu"
              className="adm-input pl-9 pr-9 [&::-webkit-search-cancel-button]:hidden"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-0 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center text-husk hover:text-foam"
                aria-label="Hapus pencarian menu"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          {categories.length > 0 && (
            <div role="group" aria-label="Filter kategori menu" className="adm-seg min-w-0">
              {['', ...categories].map((cat) => (
                <button
                  key={cat || 'all'}
                  type="button"
                  aria-pressed={selectedCategory === cat}
                  onClick={() => setSelectedCategory(cat)}
                >
                  {cat || 'Semua'}
                </button>
              ))}
            </div>
          )}
        </div>

        {error && !loading ? (
          <ErrorMessage tone="night" message={error} onRetry={fetchMenus} />
        ) : loading ? (
          <div className="space-y-px" aria-busy="true">
            <span className="sr-only">Memuat katalog menu...</span>
            {[1, 2, 3, 4, 5].map((idx) => (
              <div key={idx} className="skeleton-night h-14 rounded-sm" />
            ))}
          </div>
        ) : filteredMenus.length === 0 ? (
          <div className="border-y border-line py-14 text-center">
            <p className="font-semibold text-foam">{hasFilter ? 'Menu tidak ditemukan' : 'Belum ada menu'}</p>
            <p className="mt-1 text-sm text-husk">
              {hasFilter ? 'Ubah kata kunci atau pilih kategori lain.' : 'Menu yang ditambahkan langsung tampil di katalog pelanggan.'}
            </p>
            {hasFilter ? (
              <button type="button" onClick={resetFilters} className="adm-btn mt-4">
                Tampilkan semua menu
              </button>
            ) : (
              <button type="button" onClick={openCreate} className="adm-btn mt-4">
                <Plus className="h-4 w-4" aria-hidden="true" />
                Tambah menu
              </button>
            )}
          </div>
        ) : (
          <div className="adm-panel">
          <table className="adm-table">
            <thead>
              <tr>
                <th scope="col">Menu</th>
                <th scope="col" className="hidden md:table-cell">
                  Kategori
                </th>
                <th scope="col" className="text-right">
                  Harga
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
              {filteredMenus.map((menu) => {
                const soldOut = menu.is_available === false;
                return (
                  <tr key={menu.id}>
                    <td className="w-full max-w-0">
                      <div className="flex min-w-0 items-center gap-3">
                        <MenuThumb menu={menu} />
                        <div className="min-w-0">
                          <p data-menu-name className="truncate text-[0.9375rem] font-semibold text-foam">
                            {menu.name}
                          </p>
                          <p className="truncate text-xs text-husk">
                            <span className="md:hidden">{menu.category}</span>
                            {menu.is_featured && (
                              <span className="text-facet">
                                <span className="md:hidden"> · </span>Unggulan di beranda
                              </span>
                            )}
                            {soldOut && <span className="text-bara sm:hidden"> · Habis</span>}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="hidden whitespace-nowrap text-husk md:table-cell">{menu.category}</td>
                    <td className="whitespace-nowrap text-right tabular-nums">{formatRupiah(menu.price)}</td>
                    <td className="hidden sm:table-cell">
                      <span className={`adm-badge ${soldOut ? 'adm-badge-warn' : 'adm-badge-ready'}`}>
                        {soldOut ? 'Habis' : 'Tersedia'}
                      </span>
                    </td>
                    <td>
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => openEdit(menu)}
                          className="adm-icon-btn text-husk hover:text-foam"
                          aria-label={`Ubah ${menu.name}`}
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingMenu(menu)}
                          className="adm-icon-btn text-husk hover:text-bara"
                          aria-label={`Hapus ${menu.name}`}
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
        confirmLabel={isDeleting ? 'Menghapus...' : 'Ya, hapus'}
        busy={isDeleting}
        onConfirm={handleDelete}
      >
        {deletingMenu && (
          <p>
            Menu <strong className="text-foam">{deletingMenu.name}</strong> akan dihapus dari katalog. Tindakan ini
            tidak dapat dibatalkan.
          </p>
        )}
      </AdminDialog>
    </AdminLayout>
  );
}
