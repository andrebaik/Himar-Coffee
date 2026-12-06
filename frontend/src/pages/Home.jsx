import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  CalendarDays,
  Coffee,
  CreditCard,
  PackageCheck,
  ShoppingBag,
  Star,
  UtensilsCrossed,
} from 'lucide-react';
import client, { normalizeError } from '../api/client.js';
import SectionIntro from '../components/SectionIntro.jsx';
import EditorialFeature from '../components/EditorialFeature.jsx';
import VisitPanel from '../components/VisitPanel.jsx';
import HeroSlideshow from '../components/HeroSlideshow.jsx';
import HeroEditorial from '../components/HeroEditorial.jsx';
import MenuCard from '../features/catalog/MenuCard.jsx';
import MenuDetailModal from '../features/catalog/MenuDetailModal.jsx';
import EventCard from '../features/events/EventCard.jsx';
import { MenuCardSkeleton, EventCardSkeleton } from '../components/Skeleton.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { formatRupiah } from '../lib/format.js';

const signatureImages = [
  'https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=1200&q=85',
  'https://images.unsplash.com/photo-1447933601403-0c6688de566e?auto=format&fit=crop&w=1200&q=85',
];

// Dua menu signature yang selalu jadi wajah beranda.
const heroPriority = ['The Lost Sheep', 'Merry Gloss'];

const marqueeWords = [
  'Signature Coffee',
  'Manual Brew',
  'Pastry & Bites',
  'Live Acoustic',
  'Community Space',
  'Himar Delivery',
];

const categoryCards = [
  {
    label: 'Signature',
    category: 'Signature Coffee',
    description: 'Racikan andalan yang paling sering dipesan.',
    icon: Star,
    tone: 'bg-terracotta/10',
    iconTone: 'bg-terracotta text-white',
  },
  {
    label: 'Coffee Based',
    category: 'Coffee Based',
    description: 'Dari espresso klasik sampai kopi susu harian.',
    icon: Coffee,
    tone: 'bg-sage/10',
    iconTone: 'bg-sage text-white',
  },
  {
    label: 'Makanan',
    category: 'Main Course',
    description: 'Teman duduk untuk kopi sore yang lebih lama.',
    icon: UtensilsCrossed,
    tone: 'bg-cream-deep',
    iconTone: 'bg-espresso text-cream',
  },
];

const orderSteps = [
  {
    icon: ShoppingBag,
    title: 'Pilih menu',
    description: 'Jelajahi katalog, pilih varian, lalu masukkan ke keranjang.',
  },
  {
    icon: CreditCard,
    title: 'Bayar online',
    description: 'Checkout aman lewat Midtrans: QRIS, e-wallet, VA, atau kartu.',
  },
  {
    icon: PackageCheck,
    title: 'Ambil atau diantar',
    description: 'Ambil di kedai atau pakai Himar Delivery sesuai area layanan.',
  },
];

export default function Home() {
  const [featuredMenus, setFeaturedMenus] = useState([]);
  const [upcomingEvents, setUpcomingEvents] = useState([]);
  const [loadingMenus, setLoadingMenus] = useState(true);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [menuError, setMenuError] = useState(null);
  const [eventError, setEventError] = useState(null);
  const [selectedMenu, setSelectedMenu] = useState(null);

  const fetchFeaturedMenus = async () => {
    setLoadingMenus(true);
    setMenuError(null);
    try {
      const res = await client.get('/menus?featured=true');
      setFeaturedMenus(res.data.data || []);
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
    fetchFeaturedMenus();
    fetchUpcomingEvents();
  }, []);

  // Hero selalu menampilkan kopi signature andalan lebih dulu, bukan urutan
  // alfabetis dari API (yang bisa menaruh menu makanan di slot utama).
  const rankedFeatured = useMemo(() => {
    const rank = (menu) => {
      const priority = heroPriority.indexOf(menu.name);
      if (priority !== -1) return priority;
      return heroPriority.length + (menu.category === 'Signature Coffee' ? 0 : 1);
    };
    return [...featuredMenus].sort((a, b) => rank(a) - rank(b));
  }, [featuredMenus]);

  const featuredPair = useMemo(() => rankedFeatured.slice(0, 2), [rankedFeatured]);
  const supportingMenus = useMemo(
    () => rankedFeatured.slice(2).filter((menu) => menu.image_url).slice(0, 6),
    [rankedFeatured]
  );
  const openChat = () => document.getElementById('himar-chat-toggle')?.click();

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden pb-12 pt-6 md:pb-16 md:pt-10">
        <div
          className="pointer-events-none absolute -right-40 -top-24 h-[34rem] w-[34rem] rounded-full bg-terracotta/10 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -left-40 top-40 h-[26rem] w-[26rem] rounded-full bg-sage/10 blur-3xl"
          aria-hidden="true"
        />

        <div className="site-container relative grid items-center gap-10 lg:grid-cols-[1.02fr_0.98fr] lg:gap-14">
          <HeroEditorial onOpenChat={openChat} />

          <div className="fade-up delay-2">
            <HeroSlideshow menus={featuredPair} onSelectMenu={setSelectedMenu} />
          </div>
        </div>
      </section>

      {/* Marquee */}
      <div className="overflow-hidden border-y border-line/80 bg-surface/45 py-3.5" aria-hidden="true">
        <div className="marquee-track items-center gap-8">
          {[...marqueeWords, ...marqueeWords].map((word, index) => (
            <span
              key={`${word}-${index}`}
              className="flex items-center gap-8 whitespace-nowrap text-[0.68rem] font-semibold uppercase tracking-[0.22em] text-espresso-soft/70"
            >
              {word}
              <span className="h-1 w-1 rounded-full bg-terracotta/60" />
            </span>
          ))}
        </div>
      </div>

      {/* Menu unggulan */}
      <section className="section-space">
        <div className="site-container">
          <SectionIntro
            eyebrow="Pilihan Himar"
            title="Dua gelas yang sering jadi awal cerita."
            description="Mulai dari menu unggulan, lalu temukan minuman lain yang cocok untuk soremu."
            linkLabel="Buka semua menu"
            linkTo="/menu"
          />

          <div className="mt-10 space-y-6">
            {menuError ? (
              <ErrorMessage message={menuError} onRetry={fetchFeaturedMenus} />
            ) : loadingMenus ? (
              <div className="grid gap-6 md:grid-cols-2">
                <MenuCardSkeleton />
                <MenuCardSkeleton />
              </div>
            ) : featuredPair.length === 0 ? (
              <EmptyState
                title="Menu unggulan belum tersedia"
                description="Tambahkan menu yang ingin ditampilkan dari panel admin."
                action={
                  <Link className="btn btn-outline btn-sm" to="/menu">
                    Lihat katalog
                  </Link>
                }
              />
            ) : (
              <div className="grid gap-6">
                {featuredPair.map((menu, index) => (
                  <EditorialFeature
                    key={menu.id}
                    label={menu.category}
                    title={menu.name}
                    description={menu.description || 'Racikan Himar yang dibuat untuk dinikmati di tempat.'}
                    meta={`Mulai dari ${formatRupiah(menu.price)}`}
                    imageSrc={menu.image_url || signatureImages[index]}
                    imageAlt={`Visual ${menu.name}`}
                    actionLabel="Pilih menu ini"
                    onAction={() => setSelectedMenu(menu)}
                    reverse={index === 1}
                    tone={index === 1 ? 'dark' : 'paper'}
                    imageNote="Referensi visual"
                  />
                ))}
              </div>
            )}
          </div>

          {supportingMenus.length > 0 && (
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {supportingMenus.map((menu) => (
                <MenuCard key={menu.id} menu={menu} onSelect={setSelectedMenu} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Lini rasa */}
      <section className="pb-16 md:pb-24">
        <div className="site-container">
          <div className="rounded-[2.25rem] border border-line bg-surface/70 p-6 shadow-soft md:p-10">
            <div className="grid gap-8 md:grid-cols-[0.75fr_1.25fr] md:items-center md:gap-12">
              <div>
                <span className="eyebrow">Lini rasa</span>
                <h2 className="section-title text-balance mt-5">Pilih sesuai suasana.</h2>
                <p className="mt-4 max-w-sm text-sm leading-7 text-muted">
                  Mau fokus kerja, ngobrol lama, atau sekadar singgah sebentar — ada
                  gelas yang pas untuk tiap momen.
                </p>
                <Link to="/menu" className="link-arrow mt-6">
                  Lihat seluruh kategori
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>

              <nav className="grid gap-3 sm:grid-cols-3" aria-label="Kategori menu">
                {categoryCards.map(({ label, category, description, icon: Icon, tone, iconTone }) => (
                  <Link
                    key={category}
                    to={`/menu?category=${encodeURIComponent(category)}`}
                    className={`group flex flex-col justify-between gap-8 rounded-[1.5rem] border border-line/70 p-5 transition hover:-translate-y-1 hover:border-espresso/20 hover:shadow-soft ${tone}`}
                  >
                    <div>
                      <span className={`flex h-11 w-11 items-center justify-center rounded-2xl ${iconTone}`}>
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <h3 className="mt-5 font-display text-2xl leading-tight text-espresso">
                        {label}
                      </h3>
                      <p className="mt-2 text-xs leading-5 text-muted">{description}</p>
                    </div>
                    <span className="flex items-center justify-between text-[0.68rem] font-semibold uppercase tracking-[0.1em] text-espresso-soft">
                      Lihat pilihan
                      <ArrowUpRight className="h-4 w-4 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-terracotta" aria-hidden="true" />
                    </span>
                  </Link>
                ))}
              </nav>
            </div>
          </div>
        </div>
      </section>

      {/* Cara pesan */}
      <section className="pb-16 md:pb-24">
        <div className="site-container">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <span className="eyebrow">Cara pesan</span>
              <h2 className="section-title text-balance mt-5">Tiga langkah, tanpa ribet.</h2>
            </div>
            <p className="max-w-sm text-sm leading-7 text-muted">
              Pesan langsung dari website. Kalau lebih nyaman, WhatsApp barista tetap
              tersedia sebagai cadangan.
            </p>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {orderSteps.map(({ icon: Icon, title, description }, index) => (
              <div key={title} className="card card-hover group relative overflow-hidden p-6">
                <span className="absolute right-5 top-4 font-display text-5xl leading-none text-cream-deep transition group-hover:text-terracotta/15">
                  0{index + 1}
                </span>
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cream-deep text-terracotta">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-5 font-display text-2xl text-espresso">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Event */}
      <section className="pb-16 md:pb-24">
        <div className="site-container">
          <SectionIntro
            eyebrow="Agenda Himar"
            title="Event yang membuat kedai terasa lebih dekat."
            description="Lihat kegiatan mendatang, dari musik sampai pertemuan komunitas."
            linkLabel="Lihat jadwal"
            linkTo="/events"
          />

          <div className="mt-10">
            {eventError ? (
              <ErrorMessage message={eventError} onRetry={fetchUpcomingEvents} />
            ) : loadingEvents ? (
              <div className="grid gap-5 md:grid-cols-3">
                <EventCardSkeleton />
                <EventCardSkeleton />
                <EventCardSkeleton />
              </div>
            ) : upcomingEvents.length === 0 ? (
              <EmptyState
                icon={CalendarDays}
                title="Belum ada event mendatang"
                description="Jadwal baru akan muncul di sini setelah dipublikasikan dari panel admin."
                action={
                  <Link className="btn btn-outline btn-sm" to="/events">
                    Buka halaman event
                  </Link>
                }
              />
            ) : (
              <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
                <EventCard event={upcomingEvents[0]} featured />
                <div className="card flex flex-col justify-center gap-5 p-6 md:p-7">
                  <p className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-sage">
                    Agenda berikutnya
                  </p>
                  {upcomingEvents.slice(1).map((event) => (
                    <EventCard key={event.id} event={event} compact />
                  ))}
                  {upcomingEvents.length === 1 && (
                    <p className="text-sm leading-6 text-muted">
                      Belum ada agenda lain. Pantau halaman event untuk jadwal
                      berikutnya.
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <div id="kunjungi" className="scroll-mt-28">
        <VisitPanel />
      </div>

      {selectedMenu && <MenuDetailModal menu={selectedMenu} onClose={() => setSelectedMenu(null)} />}
    </div>
  );
}
