import React, { useEffect, useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import client, { normalizeError } from '../api/client.js';
import MenuCard from '../features/catalog/MenuCard.jsx';
import MenuDetailModal from '../features/catalog/MenuDetailModal.jsx';
import CategoryFilter from '../features/catalog/CategoryFilter.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import { sortCategories } from '../lib/categories.js';

const GRID = 'grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 md:gap-x-6 xl:grid-cols-4';

function SkeletonGrid() {
  return (
    <div className={GRID}>
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i}>
          <div className="skeleton-night aspect-[4/5] rounded-[var(--radius-card)]" />
          <div className="skeleton-night mt-4 h-4 w-2/3 rounded-full" />
        </div>
      ))}
    </div>
  );
}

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  useEffect(() => {
    client
      .get('/menus/categories')
      .then((res) => setCategories(sortCategories(res.data.data || [])))
      .catch(() => setCategories([]));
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCategory, debouncedQuery]);

  const handleCategorySelect = (category) => {
    setSelectedCategory(category);
    setSearchParams(category ? { category } : {});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('');
    setSearchParams({});
  };

  // Tanpa filter: kelompokkan per kategori supaya katalog panjang mudah dipindai.
  const groups = useMemo(() => {
    if (selectedCategory || debouncedQuery) return null;
    const order = categories.length ? categories : sortCategories([...new Set(menus.map((m) => m.category))]);
    return order
      .map((cat) => ({ cat, items: menus.filter((m) => m.category === cat) }))
      .filter((g) => g.items.length > 0);
  }, [menus, categories, selectedCategory, debouncedQuery]);

  const hasFilter = Boolean(searchQuery || selectedCategory);

  return (
    <div>
      <section className="wrap pb-6 pt-8 md:pt-14">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="display text-[clamp(3rem,9vw,6rem)]">Menu</h1>
            <p className="mt-4 max-w-[46ch] text-husk">
              Ketuk menu untuk memilih varian dan jumlah. Signature Coffee dihitung dua kali untuk minimum Himar
              Delivery.
            </p>
          </div>

          <div className="relative w-full md:max-w-sm">
            <label htmlFor="menu-search" className="sr-only">Cari menu</label>
            <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-husk" aria-hidden="true" />
            <input
              id="menu-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari menu, misalnya latte"
              className="min-h-12 w-full rounded-full border border-line-strong bg-crema pl-12 pr-12 text-foam placeholder:text-husk/80 focus:border-sand focus:outline-none [&::-webkit-search-cancel-button]:hidden"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-1 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-husk hover:text-sand"
                aria-label="Hapus pencarian"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Chip kategori menempel di bawah navbar */}
      <div className="sticky top-16 z-30 border-b border-line bg-roast/[0.97] lg:top-[4.5rem]">
        <div className="wrap py-2">
          <CategoryFilter categories={categories} selected={selectedCategory} onSelect={handleCategorySelect} />
        </div>
      </div>

      <section className="wrap pb-[var(--section-space)] pt-8" aria-live="polite">
        {error ? (
          <ErrorMessage tone="night" message={error} onRetry={fetchMenus} />
        ) : loading ? (
          <SkeletonGrid />
        ) : menus.length === 0 ? (
          <div className="py-16 text-center">
            <p className="headline text-2xl">Menu tidak ditemukan</p>
            <p className="mt-3 text-husk">
              {debouncedQuery ? `Tidak ada menu yang cocok dengan "${debouncedQuery}".` : 'Belum ada menu di kategori ini.'}
            </p>
            {hasFilter && (
              <button type="button" onClick={resetFilters} className="btn-ghost mt-6">
                Tampilkan semua menu
              </button>
            )}
          </div>
        ) : groups ? (
          <div className="grid gap-16">
            {groups.map(({ cat, items }) => (
              <section key={cat} aria-labelledby={`cat-${cat}`}>
                <div className="mb-6 flex items-baseline justify-between gap-4 border-b border-line pb-3">
                  <h2 id={`cat-${cat}`} className="headline text-2xl md:text-3xl">{cat}</h2>
                  <span className="text-sm text-husk">{items.length} menu</span>
                </div>
                <div className={GRID}>
                  {items.map((menu) => (
                    <MenuCard key={menu.id} menu={menu} onSelect={setSelectedMenu} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        ) : (
          <>
            <p className="mb-6 text-sm text-husk">{menus.length} menu</p>
            <div className={GRID}>
              {menus.map((menu) => (
                <MenuCard key={menu.id} menu={menu} onSelect={setSelectedMenu} />
              ))}
            </div>
          </>
        )}
      </section>

      <MenuDetailModal menu={selectedMenu} onClose={() => setSelectedMenu(null)} />
    </div>
  );
}
