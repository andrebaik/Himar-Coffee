import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import client, { normalizeError } from '../api/client.js';
import MenuCard from '../features/catalog/MenuCard.jsx';
import MenuDetailModal from '../features/catalog/MenuDetailModal.jsx';
import CategoryFilter from '../features/catalog/CategoryFilter.jsx';
import { MenuCardSkeleton } from '../components/Skeleton.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { compareCategories } from '../lib/categories.js';
import { useCraftPlugins } from '../craft/useCraftPlugins.js';
import MenuSketch from '../craft/components/MenuSketch.jsx';

// Gambar hiasan cukup di tiap kategori ketiga (1, 4, 7, ...) supaya tidak terlalu ramai.
// Saat difilter ke satu kategori, kategori itu selalu dapat gambar.
const SKETCH_EVERY = 3;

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

  const listScopeRef = useRef(null);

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
        setCategories([...(res.data.data || [])].sort(compareCategories));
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

  // Group menus by category section just like menu.html sections (Signature Coffee prioritized first)
  const groupedSections = useMemo(() => {
    if (menus.length === 0) return [];

    const buckets = new Map();
    menus.forEach((item) => {
      const cat = item.category || 'Menu';
      if (!buckets.has(cat)) buckets.set(cat, []);
      buckets.get(cat).push(item);
    });

    const orderedKeys = Array.from(buckets.keys()).sort(compareCategories);

    return orderedKeys.map((categoryName) => ({
      categoryName,
      items: buckets.get(categoryName),
    }));
  }, [menus]);

  useCraftPlugins(`menu:${selectedCategory}:${debouncedQuery}:${menus.length}`, {
    ready: !loading,
    scopeRef: listScopeRef,
  });

  return (
    <div data-elementor-type="wp-page" data-elementor-id="3602" className="elementor custom-css-style">
      {/* Craft Parallax Dark Hero (menu.html 1ef6e22) */}
      <section
        className="craft-page-hero is-menu-hero themegoods-parallax elementor-section elementor-top-section elementor-element"
        data-element_type="section"
      >
        <div className="craft-page-hero-overlay" aria-hidden="true" />
        <div className="craft-page-hero-inner">
          <div className="craft-page-hero-grid">
            <div className="smoove" data-minwidth="769" data-offset="15%">
              <span className="craft-script-kicker">Daftar Sajian</span>
              <h1 className="craft-page-hero-title">
                Minuman untuk pagi, sore, dan percakapan panjang.
              </h1>
            </div>

            <div className="craft-page-hero-aside smoove" data-minwidth="769" data-offset="15%">
              <p className="craft-page-hero-desc">
                Klik foto menu untuk memilih varian Hot atau Cold. Harga dasar tertera di katalog; tambahan varian dan total final dihitung otomatis saat checkout.
              </p>
              <p className="craft-page-hero-count">
                {loading ? 'Memuat koleksi…' : `${menus.length} menu ditampilkan`}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Search + Category Tabs + Craft Food Menu Sections */}
      <section className="craft-menu-main" ref={listScopeRef}>
        <div className="craft-home-container">
          <div className="craft-menu-toolbar">
            <div className="craft-search-field">
              <label htmlFor="menu-search" className="craft-search-label">
                Cari nama menu
              </label>
              <div className="craft-search-input-wrap">
                <Search className="craft-search-icon" aria-hidden="true" />
                <input
                  id="menu-search"
                  type="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Contoh: The Lost Sheep, Butterscotch, Matcha..."
                  className="craft-search-input"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="craft-search-clear"
                    aria-label="Hapus pencarian"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>

            {(searchQuery || selectedCategory) && (
              <button type="button" onClick={resetFilters} className="craft-inline-link">
                Reset filter
              </button>
            )}
          </div>

          <CategoryFilter
            categories={categories}
            selected={selectedCategory}
            onSelect={handleCategorySelect}
          />

          <div className="mt-12">
            {error ? (
              <ErrorMessage message={error} onRetry={fetchMenus} />
            ) : loading ? (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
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
                    <button type="button" className="craft-inline-link" onClick={resetFilters}>
                      Reset pencarian
                    </button>
                  )
                }
              />
            ) : (
              <div
                key={`${selectedCategory}-${debouncedQuery}`}
                className="craft-menu-sections"
              >
                {groupedSections.map((section, index) => (
                  <div
                    key={section.categoryName}
                    className="elementor-element elementor-widget elementor-widget-craftcoffee-food-menu"
                    data-element_type="widget"
                    data-widget_type="craftcoffee-food-menu.default"
                  >
                    <div className="craft-menu-section-header">
                      <h2 className="craft-menu-section-title">{section.categoryName}</h2>
                      {index % SKETCH_EVERY === 0 && (
                        <MenuSketch
                          category={section.categoryName}
                          side={(index / SKETCH_EVERY) % 2 === 0 ? 'right' : 'left'}
                        />
                      )}
                      {section.categoryName === 'Signature Coffee' && (
                        <span className="craft-menu-section-note">
                          Himar Delivery · Signature Coffee dihitung 2×
                        </span>
                      )}
                    </div>

                    <div className="food-menu-container">
                      <div className="food-menu-content-wrapper food-menu craft-food-menu-grid">
                        {section.items.map((menu) => (
                          <MenuCard key={menu.id} menu={menu} onSelect={setSelectedMenu} />
                        ))}
                      </div>
                    </div>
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
