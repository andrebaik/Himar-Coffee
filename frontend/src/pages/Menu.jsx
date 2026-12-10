import React, { useEffect, useState } from 'react';
import { Search, X } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import client, { normalizeError } from '../api/client.js';
import MenuCard from '../features/catalog/MenuCard.jsx';
import MenuDetailModal from '../features/catalog/MenuDetailModal.jsx';
import CategoryFilter from '../features/catalog/CategoryFilter.jsx';
import { MenuCardSkeleton } from '../components/Skeleton.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { Reveal } from '../components/Motion.jsx';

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
      {/* Editorial Espresso Cover Band */}
      <section className="bg-[#1a110c] text-[#fbf7f0]">
        <div className="border-b border-[#f3ece0]/15">
          <div className="editorial-container flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3.5 text-[0.65rem] font-bold uppercase tracking-[0.2em] text-[#f3ece0]/62">
            <span>Katalog Himar Coffee · Garut</span>
            <span className="text-[#e08b65]">Himar Delivery · Signature Coffee dihitung 2×</span>
          </div>
        </div>

        <div className="editorial-container grid gap-8 py-14 md:py-20 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
          <Reveal variant="up">
            <p className="editorial-kicker text-[#e08b65]">
              <span className="h-px w-7 bg-[#e08b65]" aria-hidden="true" />
              Daftar Sajian
            </p>
            <h1 className="mt-5 max-w-2xl font-serif text-[clamp(2.6rem,5.8vw,4.8rem)] font-medium leading-[0.94] tracking-[-0.045em] text-[#fbf7f0]">
              Minuman untuk pagi, sore, dan{' '}
              <em className="font-normal italic text-[#e08b65]">percakapan panjang.</em>
            </h1>
          </Reveal>

          <Reveal variant="up" delay={120} className="space-y-4 border-t border-[#f3ece0]/15 pt-6 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
            <p className="text-sm leading-7 text-[#f3ece0]/72">
              Klik foto menu untuk memilih varian Hot atau Cold. Harga dasar tertera di katalog; tambahan varian dan total final dihitung otomatis saat checkout.
            </p>
            <p className="text-[0.68rem] font-bold uppercase tracking-[0.18em] text-[#e08b65]">
              {loading ? 'Memuat koleksi…' : `${menus.length} menu ditampilkan`}
            </p>
          </Reveal>
        </div>
      </section>

      {/* Search + Category Index + Lookbook Grid */}
      <section className="section-space bg-[#f3ece0]">
        <div className="editorial-container">
          <div className="grid gap-8 border-b border-[#d3c3ad] pb-8 lg:grid-cols-[1fr_auto] lg:items-end">
            <div className="relative max-w-xl">
              <label
                htmlFor="menu-search"
                className="mb-2.5 block text-[0.65rem] font-bold uppercase tracking-[0.18em] text-[#594d44]"
              >
                Cari nama menu
              </label>
              <Search
                className="pointer-events-none absolute bottom-3.5 left-0 h-4 w-4 text-[#b5451d]"
                aria-hidden="true"
              />
              <input
                id="menu-search"
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Contoh: The Lost Sheep, Butterscotch, Matcha..."
                className="min-h-12 w-full border-b border-[#1a110c] bg-transparent pl-7 pr-10 text-base text-[#1a110c] placeholder:text-[#594d44]/65 focus:border-[#b5451d] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute bottom-1 right-0 inline-flex min-h-11 min-w-11 items-center justify-center text-[#594d44] transition hover:text-[#b5451d]"
                  aria-label="Hapus pencarian"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>

            {(searchQuery || selectedCategory) && (
              <button
                type="button"
                onClick={resetFilters}
                className="editorial-link w-fit"
              >
                Reset filter
              </button>
            )}
          </div>

          <div className="mt-7">
            <CategoryFilter
              categories={categories}
              selected={selectedCategory}
              onSelect={handleCategorySelect}
            />
          </div>

          <div className="mt-14">
            {error ? (
              <ErrorMessage message={error} onRetry={fetchMenus} />
            ) : loading ? (
              <div className="grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
                <MenuCardSkeleton />
                <MenuCardSkeleton />
                <MenuCardSkeleton />
                <MenuCardSkeleton />
                <MenuCardSkeleton />
                <MenuCardSkeleton />
              </div>
            ) : menus.length === 0 ? (
              <EmptyState
                title="Belum menemukan menu"
                description={
                  debouncedQuery
                    ? `Tidak ada menu yang cocok dengan “${debouncedQuery}”.`
                    : 'Belum ada menu tersedia di kategori ini.'
                }
                action={
                  (searchQuery || selectedCategory) && (
                    <button type="button" className="editorial-link" onClick={resetFilters}>
                      Reset pencarian
                    </button>
                  )
                }
              />
            ) : (
              <div
                key={`${selectedCategory}-${debouncedQuery}`}
                className="grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3"
              >
                {menus.map((menu, idx) => (
                  <div
                    key={menu.id}
                    className="card-cascade"
                    style={{ '--stagger-delay': `${Math.min(idx, 11) * 45}ms` }}
                  >
                    <MenuCard menu={menu} onSelect={setSelectedMenu} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      <MenuDetailModal menu={selectedMenu} onClose={() => setSelectedMenu(null)} />
    </div>
  );
}
