import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, CalendarDays, MapPin, Plus } from 'lucide-react';
import { LayoutGroup, motion } from 'motion/react';
import client, { normalizeError } from '../api/client.js';
import { getDeliverySettings } from '../api/orders.js';
import ImageWithFallback from '../components/ImageWithFallback.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import OpenStatus from '../components/OpenStatus.jsx';
import BlurText from '../components/fx/BlurText.jsx';
import GlareHover from '../components/fx/GlareHover.jsx';
import HimarEmblem from '../components/fx/HimarEmblem.jsx';
import Magnet from '../components/fx/Magnet.jsx';
import ScrollVelocity from '../components/fx/ScrollVelocity.jsx';
import MenuCard from '../features/catalog/MenuCard.jsx';
import MenuDetailModal from '../features/catalog/MenuDetailModal.jsx';
import { formatDozenQty, formatRupiah, formatTanggal } from '../lib/format.js';
import { HOURS_LABEL } from '../lib/hours.js';
import { getEventImage, getMenuImage } from '../lib/media.js';

const MAPS_URL = 'https://www.google.com/maps/search/?api=1&query=Himar+Coffee+Garut';

// Dua menu signature utama yang diprioritaskan pada beranda.
const heroPriority = ['The Lost Sheep', 'Merry Gloss'];

const DEFAULT_DELIVERY_SETTINGS = {
  delivery_enabled: true,
  delivery_fee: 8000,
  delivery_min_order: 30000,
  out_of_town_enabled: true,
  out_of_town_fee: 25000,
  out_of_town_min_qty: 36,
};

const TABS = [
  { key: 'best', label: 'Terlaris' },
  { key: 'Coffee Based', label: 'Kopi' },
  { key: 'Milky Based', label: 'Susu' },
  { key: 'Main Course', label: 'Makan' },
  { key: 'Sweet Bites', label: 'Manis' },
];

function DiamondMark() {
  return (
    <svg viewBox="0 0 20 20" className="mx-6 h-4 w-4 shrink-0 text-facet/70 md:mx-10 md:h-5 md:w-5" aria-hidden="true">
      <path d="M10 1 L19 10 L10 19 L1 10 Z" fill="currentColor" />
    </svg>
  );
}

// Artwork pengganti foto untuk menu signature yang belum difoto:
// emblem domba besar yang terpotong, bukan ikon generik.
function SignatureArt() {
  return (
    <div className="relative aspect-[5/6] overflow-hidden md:aspect-[5/6]" aria-hidden="true">
      <HimarEmblem
        title=""
        className="absolute left-1/2 top-[8%] w-[115%] -translate-x-1/2 text-sand/[0.09] transition-transform duration-[1.2s] ease-[var(--ease-out-expo)] group-hover:scale-[1.03]"
      />
    </div>
  );
}

function SkeletonGrid({ count = 6 }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 md:gap-x-6">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i}>
          <div className="skeleton-night aspect-[4/5] rounded-[var(--radius-card)]" />
          <div className="skeleton-night mt-4 h-4 w-2/3 rounded-full" />
        </div>
      ))}
    </div>
  );
}

export default function Home() {
  const [featuredMenus, setFeaturedMenus] = useState([]);
  const [catalogMenus, setCatalogMenus] = useState([]);
  const [bestSellerNames, setBestSellerNames] = useState([]);
  const [upcomingEvents, setUpcomingEvents] = useState([]);
  const [deliverySettings, setDeliverySettings] = useState(DEFAULT_DELIVERY_SETTINGS);
  const [loadingMenus, setLoadingMenus] = useState(true);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [menuError, setMenuError] = useState(null);
  const [eventError, setEventError] = useState(null);
  const [selectedMenu, setSelectedMenu] = useState(null);
  const [activeTab, setActiveTab] = useState('best');

  const fetchMenusData = async () => {
    setLoadingMenus(true);
    setMenuError(null);
    try {
      const [featuredRes, allRes, bestRes] = await Promise.allSettled([
        client.get('/menus?featured=true'),
        client.get('/menus?available=true'),
        client.get('/menus/bestsellers?limit=8'),
      ]);
      if (featuredRes.status === 'rejected') throw featuredRes.reason;

      setFeaturedMenus(featuredRes.value.data.data || []);
      if (allRes.status === 'fulfilled') setCatalogMenus(allRes.value.data.data || []);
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
      setUpcomingEvents((res.data.data || []).slice(0, 2));
    } catch (err) {
      setEventError(normalizeError(err).message);
    } finally {
      setLoadingEvents(false);
    }
  };

  useEffect(() => {
    fetchMenusData();
    fetchUpcomingEvents();
    getDeliverySettings()
      .then((data) => data && setDeliverySettings({ ...DEFAULT_DELIVERY_SETTINGS, ...data }))
      .catch(() => {});
  }, []);

  const rankedFeatured = useMemo(() => {
    const rank = (menu) => {
      const priority = heroPriority.indexOf(menu.name);
      if (priority !== -1) return priority;
      return heroPriority.length + (menu.category === 'Signature Coffee' ? 0 : 1);
    };
    return [...featuredMenus].sort((a, b) => rank(a) - rank(b));
  }, [featuredMenus]);

  const signaturePair = useMemo(() => rankedFeatured.slice(0, 2), [rankedFeatured]);

  const tabMenus = useMemo(() => {
    const pairIds = new Set(signaturePair.map((m) => m.id));
    const pool = catalogMenus.length > 0 ? catalogMenus : rankedFeatured;

    if (activeTab === 'best') {
      const fromBest = bestSellerNames
        .map((name) => pool.find((m) => m.name === name && !pairIds.has(m.id)))
        .filter(Boolean);
      const seen = new Set(fromBest.map((m) => m.id));
      const extras = rankedFeatured.filter((m) => !pairIds.has(m.id) && !seen.has(m.id));
      return [...fromBest, ...extras].slice(0, 6);
    }
    return pool.filter((m) => m.category === activeTab).slice(0, 6);
  }, [activeTab, signaturePair, catalogMenus, rankedFeatured, bestSellerNames]);

  const bestSet = useMemo(() => new Set(bestSellerNames), [bestSellerNames]);

  const stripNames = useMemo(() => {
    // Strip hanya untuk minuman: signature dulu, lalu racikan kopi/susu/teh.
    const DRINKS = new Set(['Signature Coffee', 'Coffee Based', 'Milky Based', 'Tea Based', 'Mixed Drink', 'Mocktail Coffee']);
    const pool = catalogMenus.length ? catalogMenus : rankedFeatured;
    const drinks = pool.filter((m) => DRINKS.has(m.category));
    const names = [
      ...drinks.filter((m) => m.category === 'Signature Coffee'),
      ...drinks.filter((m) => m.category !== 'Signature Coffee'),
    ].map((m) => m.name);
    const unique = [...new Set([...heroPriority, ...names])];
    return unique.slice(0, 10);
  }, [catalogMenus, rankedFeatured]);

  const openChat = () => document.getElementById('himar-chat-toggle')?.click();
  const ds = deliverySettings;

  return (
    <div>
      {/* HERO: emblem domba digambar, berlian berkilau sekali */}
      <section className="relative overflow-hidden">
        <div className="wrap relative grid items-center gap-8 pb-16 pt-6 lg:min-h-[min(calc(100svh-4.5rem),54rem)] lg:grid-cols-[1.1fr_0.9fr] lg:gap-12 lg:py-16">
          <div className="order-2 min-w-0 lg:order-1">
            <BlurText
              as="h1"
              text="Kopi untuk kawanan."
              className="display max-w-[9ch] text-[clamp(2.6rem,11vw,8.5rem)]"
              delay={0.6}
            />
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 1.3, ease: [0.16, 1, 0.3, 1] }}
            >
              <p className="prose-night mt-10 max-w-[44ch] text-lg">
                Racikan signature, makanan hangat, dan meja panjang di Tarogong Kidul, Garut. Pesan dari sini, ambil
                di bar atau kami antar.
              </p>
              <div className="mt-9 flex flex-wrap items-center gap-3">
                <Magnet>
                  <Link to="/menu" className="btn-sand min-h-14 px-6 text-base sm:px-8 sm:text-lg">
                    Pesan sekarang
                  </Link>
                </Magnet>
                <button type="button" onClick={openChat} className="btn-ghost min-h-14 px-5 sm:px-7">
                  Tanya barista
                </button>
              </div>
              <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-husk">
                <OpenStatus />
                <span>Jl. Patriot No. 12, Garut</span>
              </div>
            </motion.div>
          </div>

          <div className="order-1 flex justify-center lg:order-2 lg:justify-end">
            <HimarEmblem
              animated
              className="w-[min(78vw,22rem)] text-sand drop-shadow-[0_0_80px_rgba(239,217,189,0.08)] lg:w-full lg:max-w-[34rem]"
            />
          </div>
        </div>
      </section>

      {/* SIGNATURE: dua gelas yang jadi wajah Himar */}
      <section className="wrap pb-[var(--section-space)] pt-6" aria-labelledby="signature-title">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <h2 id="signature-title" className="headline max-w-[16ch] text-[clamp(2.2rem,5vw,3.75rem)]">
            Dua gelas yang jadi wajah Himar
          </h2>
          <p className="max-w-sm text-sm leading-6 text-husk">
            Untuk Himar Delivery, setiap Signature Coffee dihitung dua kali saat mengecek minimum pesanan.
          </p>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-2 md:gap-6">
          {menuError ? (
            <div className="md:col-span-2">
              <ErrorMessage tone="night" message={menuError} onRetry={fetchMenusData} />
            </div>
          ) : loadingMenus ? (
            [0, 1].map((i) => <div key={i} className="skeleton-night aspect-[4/5] rounded-[var(--radius-sheet)] md:aspect-[5/6]" />)
          ) : (
            signaturePair.map((menu) => (
              <GlareHover
                key={menu.id}
                as="article"
                className="group rounded-[var(--radius-sheet)] bg-crema"
              >
                {getMenuImage(menu) ? (
                  <ImageWithFallback
                    tone="night"
                    src={getMenuImage(menu)}
                    alt={`Foto ${menu.name}`}
                    aspectRatio="aspect-[4/5] md:aspect-[5/6]"
                    fallbackLabel={menu.name}
                    className="transition-transform duration-[1.2s] ease-[var(--ease-out-expo)] group-hover:scale-[1.03]"
                  />
                ) : (
                  <SignatureArt />
                )}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-roast via-roast/70 to-transparent p-5 pt-24 md:p-8 md:pt-32">
                  <h3 className="display text-[clamp(2rem,4.4vw,3.5rem)]">{menu.name}</h3>
                  {menu.description && (
                    <p className="mt-3 line-clamp-2 max-w-[40ch] text-sm leading-6 text-foam/75">{menu.description}</p>
                  )}
                  <div className="mt-5 flex items-center justify-between gap-4">
                    <span className="text-lg tabular-nums text-sand">{formatRupiah(menu.price)}</span>
                    <button
                      type="button"
                      onClick={() => setSelectedMenu(menu)}
                      className="btn-sand after:absolute after:inset-0"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      Tambah
                    </button>
                  </div>
                </div>
              </GlareHover>
            ))
          )}
        </div>
      </section>

      {/* Strip nama menu: bergerak mengikuti kecepatan scroll */}
      {stripNames.length > 0 && (
        <ScrollVelocity
          className="border-y border-line py-6 md:py-8"
          items={stripNames}
          itemClassName="display text-[clamp(2rem,6vw,4.5rem)] text-transparent [-webkit-text-stroke:1px_rgba(239,217,189,0.45)]"
          separator={<DiamondMark />}
        />
      )}

      {/* MENU: tab kategori + 6 menu */}
      <section className="wrap section-space" aria-labelledby="menu-title">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <h2 id="menu-title" className="headline text-[clamp(2.2rem,5vw,3.75rem)]">
            Sering dipesan
          </h2>
          <Link to="/menu" className="link-night">
            Semua menu
            <ArrowUpRight className="ml-1 h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <LayoutGroup id="home-tabs">
          <div role="tablist" aria-label="Kategori menu" className="no-scrollbar -mx-[var(--page-gutter)] mt-8 flex gap-1 overflow-x-auto px-[var(--page-gutter)]">
            {TABS.map((tab) => {
              const active = tab.key === activeTab;
              return (
                <button
                  key={tab.key}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  aria-controls="home-tab-panel"
                  onClick={() => setActiveTab(tab.key)}
                  className={`relative min-h-11 shrink-0 rounded-full px-5 text-[0.95rem] font-medium transition-colors duration-300 ${
                    active ? 'text-roast' : 'text-foam/70 hover:text-sand'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="home-tab-pill"
                      className="absolute inset-0 rounded-full bg-sand"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    />
                  )}
                  <span className="relative">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </LayoutGroup>

        <div id="home-tab-panel" role="tabpanel" className="mt-8">
          {loadingMenus ? (
            <SkeletonGrid />
          ) : tabMenus.length === 0 ? (
            <p className="py-12 text-husk">
              Belum ada menu di kategori ini.{' '}
              <Link to="/menu" className="link-night">Lihat semua menu</Link>
            </p>
          ) : (
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="grid grid-cols-2 gap-x-4 gap-y-9 md:grid-cols-3 md:gap-x-6"
            >
              {tabMenus.map((menu) => (
                <MenuCard
                  key={menu.id}
                  menu={menu}
                  onSelect={setSelectedMenu}
                  badge={activeTab === 'best' && bestSet.has(menu.name) ? 'Terlaris' : undefined}
                />
              ))}
            </motion.div>
          )}
        </div>
      </section>

      {/* CARA PESAN: tiga pilihan, mengikuti pengaturan admin */}
      <section className="border-t border-line bg-roast-deep" aria-labelledby="order-title">
        <div className="wrap section-space grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
          <div>
            <h2 id="order-title" className="headline max-w-[12ch] text-[clamp(2.2rem,5vw,3.75rem)]">
              Ambil, antar, atau kirim ke luar kota
            </h2>
            <p className="prose-night mt-5 max-w-[38ch]">
              Bayar online lewat QRIS atau e-wallet, lalu pantau status pesananmu dari halaman pesanan.
            </p>
          </div>

          <ul className="divide-y divide-line border-y border-line">
            <li className="grid gap-2 py-7 sm:grid-cols-[1fr_auto] sm:items-baseline sm:gap-8">
              <div>
                <h3 className="headline text-2xl md:text-3xl">Ambil di kedai</h3>
                <p className="mt-2 text-husk">Pesan dulu, tinggal ambil di bar tanpa antre.</p>
              </div>
              <p className="text-sand">Tanpa ongkir</p>
            </li>

            <li className={`grid gap-2 py-7 sm:grid-cols-[1fr_auto] sm:items-baseline sm:gap-8 ${ds.delivery_enabled ? '' : 'opacity-50'}`}>
              <div>
                <h3 className="headline text-2xl md:text-3xl">Himar Delivery</h3>
                <p className="mt-2 text-husk">
                  {ds.delivery_enabled
                    ? `Diantar kurir kedai, minimum pesanan ${formatRupiah(ds.delivery_min_order)}.`
                    : 'Sedang tidak tersedia. Pilih ambil di kedai dulu, ya.'}
                </p>
              </div>
              {ds.delivery_enabled && <p className="tabular-nums text-sand">Ongkir {formatRupiah(ds.delivery_fee)}</p>}
            </li>

            <li className={`grid gap-2 py-7 sm:grid-cols-[1fr_auto] sm:items-baseline sm:gap-8 ${ds.out_of_town_enabled ? '' : 'opacity-50'}`}>
              <div>
                <h3 className="headline text-2xl md:text-3xl">Order luar kota</h3>
                <p className="mt-2 text-husk">
                  {ds.out_of_town_enabled
                    ? `Khusus Signature Coffee, minimal ${formatDozenQty(ds.out_of_town_min_qty)}. Boleh campur rasa.`
                    : 'Sedang tidak tersedia.'}
                </p>
              </div>
              {ds.out_of_town_enabled && <p className="tabular-nums text-sand">Ongkir {formatRupiah(ds.out_of_town_fee)}</p>}
            </li>
          </ul>
        </div>
      </section>

      {/* EVENT + KUNJUNGI */}
      <section id="kunjungi" className="wrap section-space scroll-mt-24" aria-label="Event dan lokasi">
        <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
          <div>
            <div className="flex items-end justify-between gap-6">
              <h2 className="headline text-[clamp(2rem,4.4vw,3rem)]">Di kedai minggu ini</h2>
              <Link to="/events" className="link-night shrink-0">Semua event</Link>
            </div>

            <div className="mt-8 grid gap-4">
              {eventError ? (
                <ErrorMessage tone="night" message={eventError} onRetry={fetchUpcomingEvents} />
              ) : loadingEvents ? (
                <div className="skeleton-night h-32 rounded-[var(--radius-card)]" />
              ) : upcomingEvents.length === 0 ? (
                <p className="rounded-[var(--radius-card)] border border-line p-6 text-husk">
                  Belum ada event terjadwal. Jadwal baru muncul di sini begitu diumumkan.
                </p>
              ) : (
                upcomingEvents.map((event) => (
                  <Link
                    key={event.id}
                    to="/events"
                    className="group grid grid-cols-[5.5rem_1fr] gap-4 rounded-[var(--radius-card)] bg-crema p-3 transition-colors duration-300 hover:bg-crema-high sm:grid-cols-[7rem_1fr]"
                  >
                    <ImageWithFallback
                      tone="night"
                      src={getEventImage(event)}
                      alt=""
                      aspectRatio="aspect-square"
                      rounded="rounded-xl"
                      fallbackLabel=""
                    />
                    <div className="self-center py-1 pr-2">
                      <h3 className="text-lg font-semibold leading-snug text-foam">{event.title}</h3>
                      <p className="mt-2 flex items-center gap-2 text-sm text-husk">
                        <CalendarDays className="h-4 w-4 shrink-0" aria-hidden="true" />
                        {formatTanggal(event.event_date)}
                      </p>
                    </div>
                  </Link>
                ))
              )}
            </div>
          </div>

          <div className="rounded-[var(--radius-sheet)] border border-line p-6 md:p-9">
            <h2 className="headline text-[clamp(2rem,4.4vw,3rem)]">Datang ke Himar</h2>
            <dl className="mt-8 grid gap-6 text-[0.95rem]">
              <div>
                <dt className="text-husk">Alamat</dt>
                <dd className="mt-1 text-foam">Jl. Patriot No. 12, Tarogong Kidul, Garut</dd>
              </div>
              <div>
                <dt className="text-husk">Jam buka</dt>
                <dd className="mt-1 text-foam">{HOURS_LABEL}</dd>
              </div>
            </dl>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href={MAPS_URL} target="_blank" rel="noopener noreferrer" className="btn-sand">
                <MapPin className="h-4 w-4" aria-hidden="true" />
                Buka di Google Maps
              </a>
              <Link to="/kunjungi" className="btn-ghost">Detail kunjungan</Link>
            </div>
          </div>
        </div>
      </section>

      <MenuDetailModal menu={selectedMenu} onClose={() => setSelectedMenu(null)} />
    </div>
  );
}
