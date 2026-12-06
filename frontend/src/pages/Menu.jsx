import React, { useEffect, useState } from 'react';
import { Search, Sparkles, X } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import client, { normalizeError } from '../api/client.js';
import MenuCard from '../features/catalog/MenuCard.jsx';
import MenuDetailModal from '../features/catalog/MenuDetailModal.jsx';
import CategoryFilter from '../features/catalog/CategoryFilter.jsx';
import { MenuCardSkeleton } from '../components/Skeleton.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';

export default function Menu() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [menus, setMenus] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || '');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedMenu, setSelectedMenu] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(searchQuery.trim()), 350);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    const categoryFromUrl = searchParams.get('category') || '';
    if (categoryFromUrl !== selectedCategory) setSelectedCategory(categoryFromUrl);
  }, [searchParams]);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await client.get('/menus/categories');
        setCategories(res.data.data || []);
      } catch {
        setCategories([]);
      }
    };
    fetchCategories();
  }, []);

  const fetchMenus = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {};
      if (selectedCategory) params.category = selectedCategory;
      if (debouncedQuery) params.q = debouncedQuery;

      const res = await client.get('/menus', { params });
      setMenus(res.data.data || []);
    } catch (err) {
      setError(normalizeError(err).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMenus();
  }, [selectedCategory, debouncedQuery]);

  const handleCategorySelect = (category) => {
    setSelectedCategory(category);
    if (category) setSearchParams({ category });
    else setSearchParams({});
  };

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('');
    setSearchParams({});
  };

  return (
    <div>
      <section className="relative overflow-hidden pb-8 pt-10 md:pb-10 md:pt-16">
        <div
          className="pointer-events-none absolute -right-32 top-0 h-80 w-80 rounded-full bg-terracotta/10 blur-3xl"
          aria-hidden="true"
        />
        <div className="site-container relative">
          <div className="max-w-3xl">
            <span className="eyebrow">Katalog Himar</span>
            <h1 className="display-title text-balance mt-5 text-[clamp(2.5rem,5.5vw,4.6rem)]">
              Minuman untuk pagi, sore, dan percakapan panjang.
            </h1>
            <p className="mt-5 max-w-xl text-sm leading-7 text-muted md:text-base">
              Cari menu berdasarkan nama atau pilih lini rasa yang ingin kamu coba
              hari ini. Harga dasar ditampilkan; varian dihitung saat menyiapkan
              pesanan.
            </p>
          </div>
        </div>
      </section>

      <section className="pb-20 md:pb-28">
        <div className="site-container">
          <div className="rounded-[1.75rem] border border-line bg-surface p-4 shadow-soft md:p-5">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="relative w-full lg:max-w-md">
                <label htmlFor="menu-search" className="sr-only">
                  Cari menu
                </label>
                <Search
                  className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-terracotta"
                  aria-hidden="true"
                />
                <input
                  id="menu-search"
                  type="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Cari menu, contoh: Klepon Milky Coffee"
                  className="input min-h-12 rounded-full border-transparent bg-cream/70 pl-11 pr-12"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-muted transition hover:bg-surface hover:text-espresso"
                    aria-label="Hapus pencarian"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-3 text-xs text-muted lg:justify-end">
                <span className="flex items-center gap-2 rounded-full bg-cream-deep px-3 py-1.5 font-medium text-espresso-soft">
                  <Sparkles className="h-3.5 w-3.5 text-terracotta" aria-hidden="true" />
                  {loading ? 'Memuat katalog…' : `${menus.length} menu`}
                </span>
                <span className="hidden sm:inline">
                  Harga final dihitung ulang saat checkout.
                </span>
              </div>
            </div>

            <div className="mt-4 border-t border-line pt-4">
              <CategoryFilter
                categories={categories}
                selected={selectedCategory}
                onSelect={handleCategorySelect}
              />
            </div>
          </div>

          <div className="mt-8 flex items-end justify-between gap-4">
            <div>
              <p className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-sage">
                {selectedCategory || 'Semua menu'}
              </p>
              <h2 className="mt-1 font-display text-2xl text-espresso">
                {debouncedQuery ? `Hasil untuk “${debouncedQuery}”` : 'Pilihan hari ini'}
              </h2>
            </div>
            {(searchQuery || selectedCategory) && (
              <button type="button" onClick={resetFilters} className="btn btn-ghost btn-sm">
                <X className="h-4 w-4" aria-hidden="true" />
                Reset
              </button>
            )}
          </div>

          <div className="mt-5">
            {error ? (
              <ErrorMessage message={error} onRetry={fetchMenus} />
            ) : loading ? (
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {Array.from({ length: 6 }).map((_, index) => (
                  <MenuCardSkeleton key={index} />
                ))}
              </div>
            ) : menus.length === 0 ? (
              <EmptyState
                title="Belum menemukan menu"
                description={
                  debouncedQuery
                    ? `Tidak ada menu yang cocok dengan “${debouncedQuery}”.`
                    : 'Belum ada menu tersedia di lini rasa ini.'
                }
                action={
                  (searchQuery || selectedCategory) && (
                    <button type="button" className="btn btn-outline btn-sm" onClick={resetFilters}>
                      Reset pencarian
                    </button>
                  )
                }
              />
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {menus.map((menu, index) => (
                  <MenuCard
                    key={menu.id}
                    menu={menu}
                    onSelect={setSelectedMenu}
                    featured={index === 0 && !selectedCategory && !debouncedQuery}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {selectedMenu && <MenuDetailModal menu={selectedMenu} onClose={() => setSelectedMenu(null)} />}
    </div>
  );
}
