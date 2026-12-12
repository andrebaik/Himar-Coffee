import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Search, X } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import client, { normalizeError } from '../api/client.js';
import MenuRow from '../features/catalog/MenuRow.jsx';
import MenuTile from '../features/catalog/MenuTile.jsx';
import SplitMenu from '../features/catalog/SplitMenu.jsx';
import BoldMenu from '../features/catalog/BoldMenu.jsx';
import Etalase from '../features/catalog/Etalase.jsx';
import MenuBook from '../features/catalog/MenuBook.jsx';
import { formatRupiah } from '../lib/format.js';
import { getMenuImage } from '../lib/media.js';
import MenuDetailModal from '../features/catalog/MenuDetailModal.jsx';
import CategoryFilter from '../features/catalog/CategoryFilter.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import { sortCategories } from '../lib/categories.js';
import PageHeader from '../components/PageHeader.jsx';

const SIGNATURE = 'Signature Coffee';
const LIST = 'grid lg:grid-cols-2 lg:gap-x-14';

function SkeletonList() {
  return (
    <ul className={LIST} aria-hidden="true">
      {Array.from({ length: 8 }).map((_, i) => (
        <li key={i} className="flex items-center gap-4 border-b border-line py-4">
          <div className="skeleton-night h-16 w-16 shrink-0 rounded-xl" />
          <div className="flex-1">
            <div className="skeleton-night h-4 w-2/3 rounded-full" />
            <div className="skeleton-night mt-2 h-3 w-1/2 rounded-full" />
          </div>
        </li>
      ))}
    </ul>
  );
}

// Signature di pita pasir: foto besar dilebur ke warna pasir, seperti racikan di landing.
function SignatureShowcase({ items, onSelect }) {
  return (
    <section aria-labelledby="cat-signature" className="bg-sand py-12 text-roast md:py-16">
      <div className="wrap">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 id="cat-signature" className="headline text-[clamp(2rem,4.5vw,3.25rem)] [color:inherit]">Signature Coffee</h2>
          <p className="max-w-[40ch] text-roast/70">Racikan dari bar kami sendiri. Dihitung dua kali untuk minimum Himar Delivery.</p>
        </div>
        <ul className="no-scrollbar -mx-[var(--page-gutter)] mt-10 flex snap-x snap-mandatory scroll-px-[var(--page-gutter)] gap-5 overflow-x-auto px-[var(--page-gutter)] pb-2 md:mx-0 md:grid md:grid-cols-3 md:gap-8 md:overflow-visible md:px-0 lg:grid-cols-5">
          {items.map((menu) => {
            const img = getMenuImage(menu);
            const isAvailable = menu.is_available !== false;
            return (
              <li key={menu.id} className={`w-[68%] shrink-0 snap-start sm:w-[42%] md:w-auto ${isAvailable ? '' : 'opacity-50'}`}>
                <button
                  type="button"
                  onClick={() => isAvailable && onSelect(menu)}
                  disabled={!isAvailable}
                  aria-label={isAvailable ? `Pilih ${menu.name}, ${formatRupiah(menu.price)}` : `${menu.name}, sedang habis`}
                  className="group block w-full text-left disabled:cursor-default"
                >
                  <span className="relative block aspect-square overflow-hidden bg-sand">
                    {img ? (
                      <img src={img} alt="" loading="lazy" className="h-full w-full object-cover mix-blend-multiply transition-transform duration-500 ease-out group-hover:scale-[1.04] motion-reduce:transition-none" />
                    ) : (
                      <span className="flex h-full items-center justify-center bg-roast/[0.06]">
                        <span className="headline px-4 text-center text-2xl text-roast/40 [color:inherit]">{menu.name}</span>
                      </span>
                    )}
                    {isAvailable && (
                      <span aria-hidden="true" className="absolute bottom-3 right-3 inline-flex h-11 w-11 items-center justify-center rounded-full bg-roast text-sand transition-transform duration-300 group-hover:scale-110">
                        <Plus className="h-5 w-5" />
                      </span>
                    )}
                  </span>
                  <span className="mt-4 block border-t border-roast/20 pt-3">
                    <span className="flex items-baseline justify-between gap-3">
                      <span className="headline text-lg leading-snug [color:inherit]">{menu.name}</span>
                      <span className="shrink-0 tabular-nums text-roast/80">{isAvailable ? formatRupiah(menu.price) : 'Habis'}</span>
                    </span>
                    {menu.description && <span className="mt-1.5 line-clamp-2 text-sm leading-6 text-roast/65">{menu.description}</span>}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

// Gaya galeri (?gaya=galeri): masonry ubin foto dan ubin tipografi.
const MASONRY = 'columns-2 gap-4 md:columns-3 md:gap-6 xl:columns-4';

function GalleryList({ items, onSelect }) {
  return (
    <ul className={MASONRY}>
      {items.map((menu) => (
        <MenuTile key={menu.id} menu={menu} onSelect={onSelect} />
      ))}
    </ul>
  );
}

function CategoryGallery({ cat, items, onSelect }) {
  return (
    <section aria-labelledby={`cat-${cat}`}>
      <div className="mb-6 flex items-baseline justify-between gap-4">
        <h2 id={`cat-${cat}`} className="headline text-[clamp(2rem,4.5vw,3.25rem)]">{cat}</h2>
        <span className="text-sm text-husk">{items.length} menu</span>
      </div>
      <GalleryList items={items} onSelect={onSelect} />
    </section>
  );
}

function CategoryList({ cat, items, onSelect }) {
  return (
    <section aria-labelledby={`cat-${cat}`}>
      <div className="flex items-baseline justify-between gap-4 border-b border-line-strong pb-3">
        <h2 id={`cat-${cat}`} className="headline text-2xl md:text-3xl">{cat}</h2>
        <span className="text-sm text-husk">{items.length} menu</span>
      </div>
      <ul className={LIST}>
        {items.map((menu) => (
          <MenuRow key={menu.id} menu={menu} onSelect={onSelect} />
        ))}
      </ul>
    </section>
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
  // Uji coba gaya tampilan; dipertahankan saat filter kategori berubah.
  const gaya = searchParams.get('gaya') || '';
  const isGallery = gaya === 'galeri';
  // Default: split (kategori menempel di kiri). Gaya lain tetap bisa dibuka, mis. ?gaya=papan.
  const isSplit = !gaya || gaya === 'split';
  const isBold = gaya === 'berani';
  const isEtalase = gaya === 'etalase';
  const isBook = gaya === 'buku';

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
      // Buku menu memuat semua kategori; kategori di URL dipakai untuk melompat.
      if (selectedCategory && !isBook) params.category = selectedCategory;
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
    setSearchParams({ ...(category ? { category } : {}), ...(gaya ? { gaya } : {}) });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('');
    setSearchParams(gaya ? { gaya } : {});
  };

  // Tanpa filter: kelompokkan per kategori supaya katalog panjang mudah dipindai.
  const groups = useMemo(() => {
    if (debouncedQuery || (selectedCategory && !isBook)) return null;
    const order = categories.length ? categories : sortCategories([...new Set(menus.map((m) => m.category))]);
    return order
      .map((cat) => ({ cat, items: menus.filter((m) => m.category === cat) }))
      .filter((g) => g.items.length > 0);
  }, [menus, categories, selectedCategory, debouncedQuery, isBook]);

  const hasFilter = Boolean(searchQuery || selectedCategory);
  const signature = groups?.find((g) => g.cat === SIGNATURE)?.items ?? [];

  return (
    <div>
      <PageHeader
        title="Menu"
        description={
          isBook
            ? 'Ketuk harga untuk langsung menambah ke keranjang. Ketuk nama menu untuk melihat detail dan mengatur jumlah.'
            : 'Ketuk menu untuk memilih varian dan jumlah. Signature Coffee dihitung dua kali untuk minimum Himar Delivery.'
        }
      >
        <div className="relative w-full md:max-w-sm">
            <label htmlFor="menu-search" className="sr-only">Cari menu</label>
            <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-husk" aria-hidden="true" />
            <input
              id="menu-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari menu, misalnya latte"
              className="min-h-12 w-full rounded-full border border-line-strong bg-roast pl-12 pr-12 text-foam placeholder:text-husk/80 focus:border-sand focus:outline-none [&::-webkit-search-cancel-button]:hidden"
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
      </PageHeader>

      {/* Chip kategori menempel di bawah navbar */}
      <div className={`sticky top-[var(--nav-offset)] z-30 ${isSplit && !hasFilter ? 'lg:hidden' : ''} ${(isEtalase && !hasFilter) || isBook ? 'hidden' : ''} border-b border-line bg-roast/[0.97] transition-[top] duration-[450ms] ease-[var(--ease-out-quart)]`}>
        <div className="wrap py-2">
          <CategoryFilter categories={categories} selected={selectedCategory} onSelect={handleCategorySelect} />
        </div>
      </div>

      <div aria-live="polite">
        {error ? (
          <div className="wrap py-12">
            <ErrorMessage tone="night" message={error} onRetry={fetchMenus} />
          </div>
        ) : loading ? (
          <div className="wrap pb-[var(--section-space)] pt-8">
            <SkeletonList />
          </div>
        ) : menus.length === 0 ? (
          <div className="wrap py-16 text-center">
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
          isBook ? (
            <MenuBook groups={groups} onSelect={setSelectedMenu} initialCategory={selectedCategory} />
          ) : isEtalase ? (
            <Etalase groups={groups} />
          ) : isBold ? (
            <BoldMenu groups={groups} onSelect={setSelectedMenu} />
          ) : isSplit ? (
            <SplitMenu groups={groups} onSelect={setSelectedMenu} />
          ) : isGallery ? (
            <div className="wrap grid grid-cols-[minmax(0,1fr)] gap-20 pb-[var(--section-space)] pt-12">
              {groups.map(({ cat, items }) => (
                <CategoryGallery key={cat} cat={cat} items={items} onSelect={setSelectedMenu} />
              ))}
            </div>
          ) : (
          <>
            {signature.length > 0 && <SignatureShowcase items={signature} onSelect={setSelectedMenu} />}
            <div className="wrap grid gap-16 pb-[var(--section-space)] pt-14">
              {groups
                .filter((g) => g.cat !== SIGNATURE)
                .map(({ cat, items }) => (
                  <CategoryList key={cat} cat={cat} items={items} onSelect={setSelectedMenu} />
                ))}
            </div>
          </>
          )
        ) : isGallery ? (
          <div className="wrap pb-[var(--section-space)] pt-8">
            <p className="mb-6 text-sm text-husk">
              {menus.length} menu{debouncedQuery ? ` untuk "${debouncedQuery}"` : ''}
            </p>
            <GalleryList items={menus} onSelect={setSelectedMenu} />
          </div>
        ) : selectedCategory === SIGNATURE && !debouncedQuery ? (
          <SignatureShowcase items={menus} onSelect={setSelectedMenu} />
        ) : (
          <div className="wrap pb-[var(--section-space)] pt-8">
            <p className="mb-2 text-sm text-husk">
              {menus.length} menu{debouncedQuery ? ` untuk "${debouncedQuery}"` : ''}
            </p>
            <ul className={LIST}>
              {menus.map((menu) => (
                <MenuRow key={menu.id} menu={menu} onSelect={setSelectedMenu} />
              ))}
            </ul>
          </div>
        )}
      </div>

      <MenuDetailModal menu={selectedMenu} onClose={() => setSelectedMenu(null)} />
    </div>
  );
}
