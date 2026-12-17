import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import client, { normalizeError } from '../api/client.js';
import VisitPanel from '../components/VisitPanel.jsx';
import ImageWithFallback from '../components/ImageWithFallback.jsx';
import MenuDetailModal from '../features/catalog/MenuDetailModal.jsx';
import { MenuCardSkeleton, EventCardSkeleton } from '../components/Skeleton.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';
import HomeHeroSlider from '../craft/components/HomeHeroSlider.jsx';
import CraftSignatureGrid from '../craft/components/CraftSignatureGrid.jsx';
import CraftSignatureMobile from '../craft/components/CraftSignatureMobile.jsx';
import CraftShopGrid from '../craft/components/CraftShopGrid.jsx';
import CraftEventListItem from '../craft/components/CraftEventListItem.jsx';
import { STORE_MAPS_URL } from '../lib/location.js';
import { useIsMobile } from '../lib/useIsMobile.js';
import { useCraftPlugins } from '../craft/useCraftPlugins.js';

const storyImage = '/images/himar-editorial-2.jpg';
const featurePortraitImage = '/images/himar-editorial-1.jpg';

// Dua menu signature yang selalu jadi wajah utama beranda.
const heroPriority = ['The Lost Sheep', 'Merry Gloss'];

const orderGuide = [
  {
    num: '01',
    kicker: 'Katalog Digital',
    title: 'Pilih racikan & varian',
    body: 'Telusuri lebih dari tujuh puluh menu kopi, non-kopi, dan hidangan hangat lalu tentukan varian Hot atau Cold.',
  },
  {
    num: '02',
    kicker: 'Midtrans Instan',
    title: 'Bayar langsung di layar',
    body: 'Selesaikan pembayaran lewat QRIS, e-wallet, atau Virtual Account tanpa menunggu konfirmasi chat manual.',
  },
  {
    num: '03',
    kicker: 'Pickup & Himar Delivery',
    title: 'Ambil atau kami antarkan',
    body: 'Ambil langsung di Jl. Ahmad Yani No. 202 tanpa minimum, atau pilih Himar Delivery area Garut (ongkir Rp8.000, menu Signature dihitung 2×).',
  },
];

function deduplicateMenus(list) {
  const map = new Map();
  list.forEach((item) => {
    if (item && item.id != null && !map.has(item.id)) {
      map.set(item.id, item);
    }
  });
  return Array.from(map.values());
}

export default function Home() {
  const isMobile = useIsMobile();
  const SignatureMenus = isMobile ? CraftSignatureMobile : CraftSignatureGrid;
  const [featuredMenus, setFeaturedMenus] = useState([]);
  const [catalogMenus, setCatalogMenus] = useState([]);
  const [bestSellerNames, setBestSellerNames] = useState([]);
  const [upcomingEvents, setUpcomingEvents] = useState([]);
  const [loadingMenus, setLoadingMenus] = useState(true);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [menuError, setMenuError] = useState(null);
  const [eventError, setEventError] = useState(null);
  const [selectedMenu, setSelectedMenu] = useState(null);

  const dynamicScopeRef = useRef(null);

  const fetchMenusData = async () => {
    setLoadingMenus(true);
    setMenuError(null);
    try {
      const [featuredRes, allRes, bestRes] = await Promise.allSettled([
        client.get('/menus?featured=true'),
        client.get('/menus?available=true'),
        client.get('/menus/bestsellers?limit=8'),
      ]);

      if (featuredRes.status === 'rejected' && allRes.status === 'rejected') {
        throw featuredRes.reason;
      }

      setFeaturedMenus(
        featuredRes.status === 'fulfilled' ? featuredRes.value.data.data || [] : []
      );
      setCatalogMenus(allRes.status === 'fulfilled' ? allRes.value.data.data || [] : []);
      if (bestRes.status === 'fulfilled') {
        setBestSellerNames((bestRes.value.data.data || []).map((item) => item.name));
      }
    } catch (err) {
      setMenuError(normalizeError(err).message);
    } finally {
      setLoadingMenus(false);
    }
  };

  const fetchUpcomingEvents = async () => {
    setLoadingEvents(true);
    setEventError(null);
    try {
      const res = await client.get('/events?scope=upcoming');
      setUpcomingEvents((res.data.data || []).slice(0, 3));
    } catch (err) {
      setEventError(normalizeError(err).message);
    } finally {
      setLoadingEvents(false);
    }
  };

  useEffect(() => {
    fetchMenusData();
    fetchUpcomingEvents();
  }, []);

  const allAvailableMenus = useMemo(
    () => deduplicateMenus([...catalogMenus, ...featuredMenus]),
    [catalogMenus, featuredMenus]
  );

  // Keputusan K3 & Blok 4: Menu kategori "Signature Coffee" dari API
  const signatureMenus = useMemo(() => {
    const signatures = allAvailableMenus.filter((menu) => menu.category === 'Signature Coffee');
    const rank = (menu) => {
      const priority = heroPriority.indexOf(menu.name);
      return priority !== -1 ? priority : heroPriority.length;
    };
    return [...signatures].sort((a, b) => rank(a) - rank(b));
  }, [allAvailableMenus]);

  // Blok 5: Favorit dan terlaris, TANPA mengulang menu signature
  const shopMenus = useMemo(() => {
    const signatureIds = new Set(signatureMenus.map((menu) => menu.id));
    const nonSignaturePool = allAvailableMenus.filter(
      (menu) => menu.category !== 'Signature Coffee' && !signatureIds.has(menu.id)
    );
    const bestSet = new Set(bestSellerNames);
    const featuredIds = new Set(featuredMenus.map((menu) => menu.id));

    const fromBestSellers = bestSellerNames
      .map((name) => nonSignaturePool.find((menu) => menu.name === name))
      .filter(Boolean);

    const seen = new Set(fromBestSellers.map((menu) => menu.id));
    const remaining = nonSignaturePool
      .filter((menu) => !seen.has(menu.id))
      .sort((a, b) => {
        const aFeat = featuredIds.has(a.id) ? 0 : 1;
        const bFeat = featuredIds.has(b.id) ? 0 : 1;
        if (aFeat !== bFeat) return aFeat - bFeat;
        const aImg = a.image_url ? 0 : 1;
        const bImg = b.image_url ? 0 : 1;
        return aImg - bImg;
      });

    return [...fromBestSellers, ...remaining].slice(0, 6).map((menu) => ({
      ...menu,
      isBestSeller: bestSet.has(menu.name),
    }));
  }, [allAvailableMenus, signatureMenus, bestSellerNames, featuredMenus]);

  const dynamicPluginKey = `home-dyn:${isMobile}-${signatureMenus.length}-${shopMenus.length}-${upcomingEvents.length}`;
  useCraftPlugins(dynamicPluginKey, {
    ready: !loadingMenus && !loadingEvents,
    scopeRef: dynamicScopeRef,
  });

  return (
    <div data-elementor-type="wp-page" data-elementor-id="4640" className="elementor custom-css-style">
      {/* 1. BLOK 1 — Slider Parallax Hero (home-3.html Screenshot 7) */}
      <HomeHeroSlider key="craft-home-hero-slider" />

      <div ref={dynamicScopeRef}>
        {/* 2. BLOK 2 — Discover / Catatan Kedai + Photo & About Us (home-3.html Screenshot 6) */}
        <section
          className="craft-story-section elementor-section elementor-top-section elementor-element"
          data-element_type="section"
        >
          <div className="craft-home-container">
            <div className="craft-hairline-v" aria-hidden="true" />

            <div className="craft-story-top-heading smoove" data-minwidth="769" data-offset="15%">
              <span className="craft-script-kicker">Garut Kota</span>
              <h2 className="craft-display-heading">Catatan Kedai</h2>
            </div>

            <div className="craft-story-grid">
              <div className="craft-story-media-wrap smoove" data-minwidth="769" data-offset="15%">
                <div className="craft-story-media-frame">
                  <ImageWithFallback
                    src={storyImage}
                    alt="Catatan Kedai Himar Coffee Garut"
                    aspectRatio="aspect-[4/3]"
                    fallbackLabel="Himar Coffee Garut"
                  />
                </div>
                <div className="craft-story-floating-word">Himar Garut</div>
              </div>

              <div className="smoove" data-minwidth="769" data-offset="15%">
                <div className="craft-story-about-head">
                  <span className="craft-story-about-line" aria-hidden="true" />
                  <h3 className="craft-story-about-title">Tentang Himar</h3>
                </div>

                <p className="craft-story-manifesto">
                  Di antara sejuknya angin sore Garut dan obrolan yang tak perlu terburu-buru, setiap cangkir di Himar diracik segar — dari{' '}
                  <em>The Lost Sheep</em> yang cerah sampai{' '}
                  <em>Merry Gloss</em> yang hangat.
                </p>

                <p className="craft-story-address">
                  <a href={STORE_MAPS_URL} target="_blank" rel="noopener noreferrer">
                    Jl. Ahmad Yani No. 202, Kota Wetan · Garut Kota, Kab. Garut, Jawa Barat 44111
                  </a>
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 3. BLOK 3 — Banner Parallax "Tasty Menus" dengan Torn Cream Edges (home-3.html Screenshot 5) */}
        <div className="craft-brush-edge is-top-cream" aria-hidden="true" />
        <section
          className="craft-parallax-banner themegoods-parallax elementor-section elementor-top-section elementor-element"
          data-element_type="section"
        >
          <div className="craft-parallax-overlay" aria-hidden="true" />
          <div className="craft-parallax-content smoove" data-minwidth="769" data-offset="15%">
            <span className="craft-script-kicker">Pilihan Utama Barista</span>
            <h2 className="craft-display-heading is-light">Menu Signature</h2>
            <p className="craft-parallax-desc">
              Racikan signature khas kami. Dalam layanan Himar Delivery, setiap menu Signature Coffee dihitung 2× untuk memenuhi syarat minimum pesanan.
            </p>
          </div>
        </section>
        <div className="craft-brush-edge is-bottom-cream" aria-hidden="true" />

        {/* 4. BLOK 4 — 3 Kartu Portrait Signature Coffee dari API (home-3.html Screenshot 4) */}
        <section
          className="craft-signature-section elementor-section elementor-top-section elementor-element"
          data-element_type="section"
          aria-label="Signature Coffee"
        >
          <div className="craft-home-container">
            {menuError ? (
              <ErrorMessage message={menuError} onRetry={fetchMenusData} />
            ) : loadingMenus ? (
              <div className="grid gap-7 md:grid-cols-3">
                <MenuCardSkeleton />
                <MenuCardSkeleton />
                <MenuCardSkeleton />
              </div>
            ) : signatureMenus.length === 0 ? (
              <EmptyState
                title="Menu unggulan belum tersedia"
                description="Tambahkan menu yang ingin ditampilkan dari panel admin."
                action={
                  <Link className="craft-inline-link" to="/menu">
                    Lihat katalog
                  </Link>
                }
              />
            ) : (
              <SignatureMenus menus={signatureMenus} onSelectMenu={setSelectedMenu} />
            )}
          </div>
        </section>

        {/* 4B / BLOK 6 — Quote + Portrait Photo + Overlapping Black Card (home-3.html Screenshot 3) */}
        <section
          className="craft-editorial-feature-section elementor-section elementor-top-section elementor-element"
          data-element_type="section"
        >
          <div className="craft-home-container">
            <div className="craft-editorial-feature-grid">
              <div className="craft-quote-col smoove" data-minwidth="769" data-offset="15%">
                <div className="craft-quote-line" aria-hidden="true" />
                <h2 className="craft-quote-title">
                  Kopi yang dinikmati bersama teman selalu terasa lebih hangat.
                </h2>
                <p className="craft-quote-signature">Himar Coffee</p>
                <p className="craft-quote-sub">Kota Wetan · Garut Kota</p>
              </div>

              <div className="craft-center-photo-col smoove" data-minwidth="769" data-offset="15%">
                <ImageWithFallback
                  src={featurePortraitImage}
                  alt="Seduhan kopi Himar Coffee Garut"
                  aspectRatio="h-full w-full"
                  fallbackLabel="Himar Coffee Garut"
                />
              </div>

              <div className="craft-black-overlap-card smoove" data-minwidth="769" data-offset="15%">
                <h3 className="craft-black-card-title">
                  Dari layar ponsel ke meja bar dalam tiga langkah.
                </h3>

                <div className="craft-black-card-steps">
                  {orderGuide.map((step) => (
                    <p key={step.num} className="craft-black-card-step">
                      <strong>
                        {step.num} · {step.title}:
                      </strong>{' '}
                      {step.body}
                    </p>
                  ))}
                </div>

                <Link to="/menu" className="craft-black-card-btn">
                  <span>Mulai pesan sekarang</span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 5. BLOK 5 — Banner "Our Shop" + Grid Favorit & Terlaris (home-3.html Screenshots 1 & 2) */}
        <div className="craft-brush-edge is-top-cream" aria-hidden="true" />
        <section
          className="craft-parallax-banner is-shop-banner themegoods-parallax elementor-section elementor-top-section elementor-element"
          data-element_type="section"
        >
          <div className="craft-parallax-overlay" aria-hidden="true" />
          <div className="craft-parallax-content smoove" data-minwidth="769" data-offset="15%">
            <span className="craft-script-kicker">Paling Sering Dipesan</span>
            <h2 className="craft-display-heading is-light">Favorit Bar</h2>
            <p className="craft-parallax-desc">
              Klik foto untuk melihat detail varian Hot/Cold dan tambahkan langsung ke pesananmu.
            </p>
          </div>
        </section>
        <div className="craft-brush-edge is-bottom-cream" aria-hidden="true" />

        <section
          className="craft-shop-section elementor-section elementor-top-section elementor-element"
          data-element_type="section"
        >
          <div className="craft-home-container">
            {menuError ? (
              <ErrorMessage message={menuError} onRetry={fetchMenusData} />
            ) : loadingMenus ? (
              <div className="grid gap-7 md:grid-cols-3">
                <MenuCardSkeleton />
                <MenuCardSkeleton />
                <MenuCardSkeleton />
              </div>
            ) : shopMenus.length === 0 ? (
              <EmptyState
                title="Menu unggulan belum tersedia"
                description="Tambahkan menu yang ingin ditampilkan dari panel admin."
                action={
                  <Link className="craft-inline-link" to="/menu">
                    Lihat semua 74 menu
                  </Link>
                }
              />
            ) : (
              <>
                <CraftShopGrid menus={shopMenus} onSelectMenu={setSelectedMenu} />
                <div className="mt-12 text-center">
                  <Link to="/menu" className="craft-btn-outline">
                    <span>Lihat semua 74 menu</span>
                    <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </Link>
                </div>
              </>
            )}
          </div>
        </section>

        {/* 7. BLOK 7 — Agenda Himar (Gaya blog-list.html) */}
        <section
          className="craft-agenda-section elementor-section elementor-top-section elementor-element"
          data-element_type="section"
        >
          <div className="craft-home-container">
            <div className="craft-section-head-split smoove" data-minwidth="769" data-offset="15%">
              <div>
                <span className="craft-script-kicker">Agenda Himar</span>
                <h2 className="craft-display-heading">Pertemuan di Kedai</h2>
                <p className="craft-section-head-desc">
                  Dari panggung akustik akhir pekan sampai sesi berbagi komunitas kopi di Garut.
                </p>
              </div>
              <Link to="/events" className="craft-inline-link">
                <span>Lihat semua jadwal</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </Link>
            </div>

            {eventError ? (
              <ErrorMessage message={eventError} onRetry={fetchUpcomingEvents} />
            ) : loadingEvents ? (
              <div className="grid gap-7">
                <EventCardSkeleton />
                <EventCardSkeleton />
              </div>
            ) : upcomingEvents.length === 0 ? (
              <EmptyState
                title="Belum ada event mendatang"
                description="Jadwal baru akan muncul di sini setelah dipublikasikan dari panel admin."
                action={
                  <Link className="craft-inline-link" to="/events">
                    Buka halaman event
                  </Link>
                }
              />
            ) : (
              <div
                className="elementor-element elementor-widget elementor-widget-craftcoffee-blog-posts"
                data-element_type="widget"
                data-widget_type="craftcoffee-blog-posts.default"
              >
                <div className="elementor-widget-container">
                  <div className="blog-post-content-wrapper layout-list craft-event-list">
                    {upcomingEvents.map((event) => (
                      <CraftEventListItem key={event.id} event={event} />
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* 8. BLOK 8 — Kunjungi (VisitPanel bergaya Craft) */}
        <div id="kunjungi" className="scroll-mt-24">
          <VisitPanel />
        </div>
      </div>

      <MenuDetailModal menu={selectedMenu} onClose={() => setSelectedMenu(null)} />
    </div>
  );
}
