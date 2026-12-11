import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import client, { normalizeError } from '../api/client.js';
import VisitPanel from '../components/VisitPanel.jsx';
import ImageWithFallback from '../components/ImageWithFallback.jsx';
import { EditorialMarquee } from '../components/Motion.jsx';
import MenuDetailModal from '../features/catalog/MenuDetailModal.jsx';
import { MenuCardSkeleton, EventCardSkeleton } from '../components/Skeleton.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';
import HomeHeroSlider from '../craft/components/HomeHeroSlider.jsx';
import CraftSignatureGrid from '../craft/components/CraftSignatureGrid.jsx';
import CraftShopGrid from '../craft/components/CraftShopGrid.jsx';
import CraftEventListItem from '../craft/components/CraftEventListItem.jsx';
import { useCraftPlugins } from '../craft/useCraftPlugins.js';

const storyImage = '/images/himar-editorial-2.jpg';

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
    body: 'Ambil langsung di Jl. Patriot No. 12 tanpa minimum, atau pilih Himar Delivery area Garut (ongkir Rp8.000, menu Signature dihitung 2×).',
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

  // Re-initialize Craft plugins once dynamic API blocks finish rendering, without touching memoized Hero slider
  const dynamicPluginKey = `home-dyn:${signatureMenus.length}-${shopMenus.length}-${upcomingEvents.length}`;
  useCraftPlugins(dynamicPluginKey, {
    ready: !loadingMenus && !loadingEvents,
    scopeRef: dynamicScopeRef,
  });

  return (
    <div data-elementor-type="wp-page" data-elementor-id="4640" className="elementor custom-css-style">
      {/* 1. BLOK 1 — Slider Parallax Hero (home-3.html: craftcoffee-slider-parallax) */}
      <HomeHeroSlider key="craft-home-hero-slider" />

      <div ref={dynamicScopeRef}>
        {/* 2. BLOK 2 — Teks Berjalan + Our Story & About Us ("Catatan Kedai") */}
        <EditorialMarquee tone="dark" className="craft-marquee-bar" />

        <section
          className="craft-story-section elementor-section elementor-top-section elementor-element"
          data-element_type="section"
        >
          <div className="craft-home-container">
            <div className="craft-story-top-heading smoove" data-minwidth="769" data-offset="15%">
              <span className="craft-script-kicker">Tarogong Kidul · Garut</span>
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
                <div
                  className="craft-story-floating-word elementor-element"
                  data-element_type="widget"
                  data-settings='{"craftcoffee_ext_is_scrollme":"true","craftcoffee_ext_scrollme_translatey":{"unit":"px","size":-28,"sizes":[]},"craftcoffee_ext_scrollme_disable":"mobile","craftcoffee_ext_scrollme_smoothness":{"unit":"px","size":30,"sizes":[]},"craftcoffee_ext_scrollme_scalex":{"unit":"px","size":1,"sizes":[]},"craftcoffee_ext_scrollme_scaley":{"unit":"px","size":1,"sizes":[]},"craftcoffee_ext_scrollme_scalez":{"unit":"px","size":1,"sizes":[]},"craftcoffee_ext_scrollme_rotatex":{"unit":"px","size":0,"sizes":[]},"craftcoffee_ext_scrollme_rotatey":{"unit":"px","size":0,"sizes":[]},"craftcoffee_ext_scrollme_rotatez":{"unit":"px","size":0,"sizes":[]},"craftcoffee_ext_scrollme_translatex":{"unit":"px","size":0,"sizes":[]},"craftcoffee_ext_scrollme_translatez":{"unit":"px","size":0,"sizes":[]}}'
                >
                  Tarogong Kidul
                </div>
              </div>

              <div className="craft-story-copy smoove" data-minwidth="769" data-offset="15%">
                <div className="craft-story-divider" aria-hidden="true" />
                <p className="craft-story-manifesto">
                  Di antara sejuknya angin sore Garut dan obrolan yang tak perlu terburu-buru, setiap cangkir di Himar diracik segar — dari{' '}
                  <em>The Lost Sheep</em> yang cerah sampai{' '}
                  <em>Merry Gloss</em> yang hangat.
                </p>
                <p className="craft-story-address">
                  Jl. Patriot No. 12
                  <br />
                  Tarogong Kidul, Kab. Garut
                  <br />
                  Jawa Barat
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 3. BLOK 3 — Banner "Tasty Menus" (Parallax Banner: Pilihan Utama Barista) */}
        <section
          className="craft-parallax-banner themegoods-parallax elementor-section elementor-top-section elementor-element"
          data-element_type="section"
        >
          <div className="craft-parallax-overlay" aria-hidden="true" />
          <div className="craft-parallax-content smoove" data-minwidth="769" data-offset="15%">
            <span className="craft-script-kicker">Pilihan Utama Barista</span>
            <h2 className="craft-display-heading is-light">Dua gelas yang jadi wajah Himar.</h2>
            <p className="craft-parallax-desc">
              Racikan signature khas kami. Dalam layanan Himar Delivery, setiap menu Signature Coffee dihitung 2× untuk memenuhi syarat minimum pesanan.
            </p>
            <Link to="/menu" className="craft-btn-outline is-light">
              <span>Buka seluruh katalog</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </Link>
          </div>
        </section>

        {/* 4. BLOK 4 — Kartu Menu Kategori "Signature Coffee" dari API (Keputusan K3, craftcoffee-service-grid) */}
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
              <CraftSignatureGrid menus={signatureMenus} onSelectMenu={setSelectedMenu} />
            )}
          </div>
        </section>

        {/* 5. BLOK 5 — Grid "Our Shop" (craftcoffee-woocommerce-grid: Favorit & Terlaris tanpa Signature) */}
        <section
          className="craft-shop-section elementor-section elementor-top-section elementor-element"
          data-element_type="section"
        >
          <div className="craft-home-container">
            <div className="craft-section-head-split smoove" data-minwidth="769" data-offset="15%">
              <div>
                <span className="craft-script-kicker">Paling Sering Dipesan</span>
                <h2 className="craft-display-heading">Favorit dari meja bar hari ini.</h2>
                <p className="craft-section-head-desc">
                  Klik foto untuk melihat detail varian Hot/Cold dan tambahkan langsung ke pesananmu.
                </p>
              </div>
              <Link to="/menu" className="craft-inline-link">
                <span>Lihat semua 74 menu</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </Link>
            </div>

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
              <CraftShopGrid menus={shopMenus} onSelectMenu={setSelectedMenu} />
            )}
          </div>
        </section>

        {/* 6. BLOK 6 — Blok Gelap "History" (#1e1d19: Cara Pesan Tiga Langkah) */}
        <section
          className="craft-history-section elementor-section elementor-top-section elementor-element"
          data-element_type="section"
        >
          <div className="craft-home-container">
            <div className="craft-section-head-split smoove" data-minwidth="769" data-offset="15%">
              <div>
                <span className="craft-script-kicker">Pesan Tanpa Antre</span>
                <h2 className="craft-display-heading is-light">
                  Dari layar ponsel ke meja bar dalam tiga langkah.
                </h2>
              </div>
              <Link to="/menu" className="craft-inline-link is-light">
                <span>Mulai pesan sekarang</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </Link>
            </div>

            <div className="craft-history-steps">
              {orderGuide.map((step, idx) => (
                <article
                  key={step.num}
                  className="craft-history-step smoove"
                  data-delay={String(100 + idx * 120)}
                  data-minwidth="769"
                  data-offset="15%"
                >
                  <div className="craft-history-step-top">
                    <span className="craft-history-num">{step.num}</span>
                    <span className="craft-history-kicker">{step.kicker}</span>
                  </div>
                  <div>
                    <h3 className="craft-history-step-title">{step.title}</h3>
                    <p className="craft-history-step-body">{step.body}</p>
                  </div>
                </article>
              ))}
            </div>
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
                <h2 className="craft-display-heading">
                  Pertemuan kecil yang membuat kedai hidup.
                </h2>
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
