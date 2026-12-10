import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Plus } from 'lucide-react';
import client, { normalizeError } from '../api/client.js';
import SectionIntro from '../components/SectionIntro.jsx';
import EditorialFeature from '../components/EditorialFeature.jsx';
import VisitPanel from '../components/VisitPanel.jsx';
import ImageWithFallback from '../components/ImageWithFallback.jsx';
import { EditorialMarquee, Reveal } from '../components/Motion.jsx';
import MenuDetailModal from '../features/catalog/MenuDetailModal.jsx';
import EventCard from '../features/events/EventCard.jsx';
import { MenuCardSkeleton, EventCardSkeleton } from '../components/Skeleton.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { formatRupiah } from '../lib/format.js';
import { getMenuImage } from '../lib/media.js';

const heroImage =
  'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1800&q=85';

const signatureImages = [
  'https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=1400&q=85',
  'https://images.unsplash.com/photo-1447933601403-0c6688de566e?auto=format&fit=crop&w=1400&q=85',
];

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

const flavorIndex = [
  {
    num: '01',
    label: 'Signature Coffee',
    category: 'Signature Coffee',
    cue: 'Karakter khas Himar · dihitung 2× untuk syarat delivery',
  },
  {
    num: '02',
    label: 'Coffee Based',
    category: 'Coffee Based',
    cue: 'Butterscotch Latte, Cappuccino, hingga Americano',
  },
  {
    num: '03',
    label: 'Milky Based',
    category: 'Milky Based',
    cue: 'Matcha, cokelat, dan minuman lembut tanpa kafein',
  },
  {
    num: '04',
    label: 'Main Course',
    category: 'Main Course',
    cue: 'Sajian hangat untuk menemani obrolan panjang',
  },
  {
    num: '05',
    label: 'Sweet Bites',
    category: 'Sweet Bites',
    cue: 'Croissant, roti bakar, dan kudapan pendamping kopi',
  },
];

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

  const fetchMenusData = async () => {
    setLoadingMenus(true);
    setMenuError(null);
    try {
      const [featuredRes, allRes, bestRes] = await Promise.allSettled([
        client.get('/menus?featured=true'),
        client.get('/menus?available=true'),
        client.get('/menus/bestsellers?limit=8'),
      ]);

      if (featuredRes.status === 'rejected') {
        throw featuredRes.reason;
      }

      setFeaturedMenus(featuredRes.value.data.data || []);
      if (allRes.status === 'fulfilled') {
        setCatalogMenus(allRes.value.data.data || []);
      }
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

  const rankedFeatured = useMemo(() => {
    const rank = (menu) => {
      const priority = heroPriority.indexOf(menu.name);
      if (priority !== -1) return priority;
      return heroPriority.length + (menu.category === 'Signature Coffee' ? 0 : 1);
    };
    return [...featuredMenus].sort((a, b) => rank(a) - rank(b));
  }, [featuredMenus]);

  const featuredPair = useMemo(() => rankedFeatured.slice(0, 2), [rankedFeatured]);

  // Galeri foto dominan: utamakan menu terlaris yang punya foto (selain 2 signature utama),
  // lalu lengkapi dengan menu unggulan lainnya agar selalu tampil 6 item yang menggugah selera.
  const galleryMenus = useMemo(() => {
    const pairIds = new Set(featuredPair.map((m) => m.id));
    const bestSet = new Set(bestSellerNames);
    const pool = catalogMenus.length > 0 ? catalogMenus : rankedFeatured;

    const fromBestSellers = bestSellerNames
      .map((name) => pool.find((m) => m.name === name && !pairIds.has(m.id) && m.image_url))
      .filter(Boolean);

    const seen = new Set(fromBestSellers.map((m) => m.id));
    const extras = rankedFeatured.filter(
      (m) => !pairIds.has(m.id) && !seen.has(m.id) && m.image_url
    );

    return [...fromBestSellers, ...extras].slice(0, 6).map((menu) => ({
      ...menu,
      isBestSeller: bestSet.has(menu.name),
    }));
  }, [featuredPair, catalogMenus, rankedFeatured, bestSellerNames]);

  const openChat = () => {
    document.getElementById('himar-chat-toggle')?.click();
  };

  return (
    <div>
      {/* 1. COVER SPREAD HERO — Deep Espresso Magazine Masthead */}
      <section className="relative overflow-hidden bg-[#1a110c] text-[#fbf7f0]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-[34rem] w-[34rem] rounded-full bg-[#b5451d]/18 blur-3xl"
        />

        <div className="relative border-b border-[#f3ece0]/15">
          <div className="editorial-container flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3.5 text-[0.65rem] font-bold uppercase tracking-[0.2em] text-[#f3ece0]/62">
            <span>Tarogong Kidul · Garut</span>
            <span className="hidden md:inline">7°12′S 107°54′E · Jl. Patriot No. 12</span>
            <span className="text-[#e08b65]">Buka Setiap Hari · 10.00–22.00 WIB</span>
          </div>
        </div>

        <div className="editorial-container relative grid gap-12 py-12 md:py-16 lg:grid-cols-[1.06fr_0.94fr] lg:items-stretch lg:gap-16 lg:py-20">
          <div className="flex flex-col justify-between gap-12 py-2 lg:py-6">
            <div className="space-y-8">
              <Reveal variant="up" delay={40}>
                <p className="editorial-kicker text-[#e08b65]">
                  <span className="h-px w-8 bg-[#e08b65]" aria-hidden="true" />
                  Edisi Kedai Kopi Priangan
                </p>
              </Reveal>

              <Reveal variant="up" delay={110}>
                <h1 className="max-w-[12ch] font-serif text-[clamp(3.1rem,7.2vw,6.4rem)] font-medium leading-[0.91] tracking-[-0.045em] text-[#fbf7f0]">
                  Kopi pelan untuk{' '}
                  <em className="font-normal italic text-[#e08b65]">sore di Garut.</em>
                </h1>
              </Reveal>

              <Reveal variant="up" delay={190}>
                <p className="max-w-md text-base leading-8 text-[#f3ece0]/72 md:text-lg">
                  Racikan kopi signature, makanan hangat, dan ruang duduk yang tenang di jantung Tarogong Kidul — nikmati di meja bar atau pesan langsung dari ponsel.
                </p>
              </Reveal>
            </div>

            <div className="space-y-10">
              <Reveal variant="up" delay={260} className="flex flex-wrap items-center gap-5">
                <Link
                  to="/menu"
                  className="btn-editorial-primary group inline-flex min-h-13 items-center gap-3 bg-[#b5451d] px-7 text-xs font-bold uppercase tracking-[0.16em] text-[#fbf7f0] hover:bg-[#cf5326]"
                >
                  Lihat Katalog &amp; Pesan
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
                </Link>
                <button
                  type="button"
                  onClick={openChat}
                  className="group inline-flex min-h-13 items-center gap-2.5 border-b border-[#f3ece0]/45 pb-1 text-xs font-bold uppercase tracking-[0.16em] text-[#fbf7f0] transition-colors duration-300 hover:border-[#e08b65] hover:text-[#e08b65]"
                >
                  Tanya Barista AI
                  <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                </button>
              </Reveal>

              <Reveal variant="up" delay={340} className="grid grid-cols-2 gap-6 border-t border-[#f3ece0]/15 pt-6 sm:grid-cols-3">
                <div>
                  <p className="text-[0.62rem] font-bold uppercase tracking-[0.18em] text-[#f3ece0]/45">
                    Koleksi
                  </p>
                  <p className="mt-1.5 font-serif text-xl text-[#fbf7f0]">74+ Sajian</p>
                </div>
                <div>
                  <p className="text-[0.62rem] font-bold uppercase tracking-[0.18em] text-[#f3ece0]/45">
                    Pembayaran
                  </p>
                  <p className="mt-1.5 font-serif text-xl text-[#fbf7f0]">QRIS &amp; E-Wallet</p>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <p className="text-[0.62rem] font-bold uppercase tracking-[0.18em] text-[#f3ece0]/45">
                    Pengantaran
                  </p>
                  <p className="mt-1.5 font-serif text-xl text-[#e08b65]">Himar Delivery</p>
                </div>
              </Reveal>
            </div>
          </div>

          <Reveal variant="scale" delay={140} className="flex flex-col">
            <figure className="group relative flex flex-1 flex-col border border-[#f3ece0]/15 bg-[#241812]">
              <div className="image-frame min-h-[25rem] flex-1 lg:min-h-[38rem]">
                <ImageWithFallback
                  src={heroImage}
                  alt="Suasana seduh kopi hangat di Himar Coffee Garut"
                  aspectRatio="aspect-[4/5] lg:aspect-auto lg:h-full"
                  fallbackLabel="Ruang Seduh Himar Coffee Garut"
                  className="h-full transition-transform duration-1000 ease-[var(--ease-out-expo)] group-hover:scale-[1.03]"
                />
                <div className="absolute left-4 top-4 inline-flex items-center gap-2 border border-[#fbf7f0]/20 bg-[#1a110c]/80 px-3.5 py-2 text-[0.62rem] font-bold uppercase tracking-[0.16em] text-[#fbf7f0] backdrop-blur-md">
                  <span className="h-2 w-2 rounded-full bg-[#6f8f72] animate-pulse" aria-hidden="true" />
                  Sedang Menyeduh · 10.00–22.00 WIB
                </div>
              </div>
              <figcaption className="flex items-center justify-between gap-4 border-t border-[#f3ece0]/15 px-5 py-3.5 text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-[#f3ece0]/62">
                <span>Fig. 01 — Ruang Seduh Himar</span>
                <span>Tarogong Kidul, Garut</span>
              </figcaption>
            </figure>
          </Reveal>
        </div>
      </section>

      {/* EDITORIAL TICKER MARQUEE */}
      <EditorialMarquee tone="dark" />

      {/* 2. EDITORIAL MANIFESTO — Identitas Lokal Garut */}
      <section className="border-b border-[#d3c3ad] bg-[#f3ece0] py-20 md:py-28">
        <div className="editorial-container grid gap-10 lg:grid-cols-12 lg:gap-12">
          <Reveal variant="up" className="lg:col-span-3">
            <p className="editorial-kicker text-[#38533b]">
              <span className="h-px w-6 bg-[#38533b]" aria-hidden="true" />
              Catatan Kedai
            </p>
            <p className="mt-3 text-xs leading-6 text-[#594d44]">
              Jl. Patriot No. 12<br />
              Tarogong Kidul, Kab. Garut<br />
              Jawa Barat
            </p>
          </Reveal>

          <Reveal variant="up" delay={120} className="lg:col-span-9">
            <p className="max-w-4xl font-serif text-2xl font-normal leading-[1.22] tracking-[-0.025em] text-[#1a110c] sm:text-3xl md:text-[2.65rem] md:leading-[1.14]">
              Di antara sejuknya angin sore Garut dan obrolan yang tak perlu terburu-buru, setiap cangkir di Himar diracik segar — dari{' '}
              <em className="italic text-[#b5451d]">The Lost Sheep</em> yang cerah sampai{' '}
              <em className="italic text-[#b5451d]">Merry Gloss</em> yang hangat.
            </p>
          </Reveal>
        </div>
      </section>

      {/* 3. DUA GELAS SIGNATURE — Asymmetric Editorial Spreads */}
      <section className="section-space bg-[#f3ece0]">
        <div className="editorial-container">
          <Reveal variant="up">
            <SectionIntro
              eyebrow="Pilihan Utama Barista"
              title="Dua gelas yang jadi wajah Himar."
              description="Racikan signature khas kami. Dalam layanan Himar Delivery, setiap menu Signature Coffee dihitung 2× untuk memenuhi syarat minimum pesanan."
              linkLabel="Buka seluruh katalog"
              linkTo="/menu"
            />
          </Reveal>

          <div className="mt-14 space-y-8">
            {menuError ? (
              <ErrorMessage message={menuError} onRetry={fetchMenusData} />
            ) : loadingMenus ? (
              <div className="grid gap-8 md:grid-cols-2">
                <MenuCardSkeleton />
                <MenuCardSkeleton />
              </div>
            ) : featuredPair.length === 0 ? (
              <EmptyState
                title="Menu unggulan belum tersedia"
                description="Tambahkan menu yang ingin ditampilkan dari panel admin."
                action={<Link className="editorial-link" to="/menu">Lihat katalog</Link>}
              />
            ) : (
              featuredPair.map((menu, index) => (
                <Reveal key={menu.id} variant="up" delay={index * 110}>
                  <EditorialFeature
                    indexLabel={`0${index + 1} / SIGNATURE`}
                    label={menu.category}
                    title={menu.name}
                    description={
                      menu.description ||
                      'Racikan khas Himar Coffee Garut yang dibuat segar untuk dinikmati pelan.'
                    }
                    meta={formatRupiah(menu.price)}
                    imageSrc={menu.image_url || signatureImages[index]}
                    imageAlt={`Foto menu ${menu.name}`}
                    actionLabel="Pesan menu ini"
                    onAction={() => setSelectedMenu(menu)}
                    reverse={index === 1}
                    tone={index === 1 ? 'dark' : 'paper'}
                  />
                </Reveal>
              ))
            )}
          </div>
        </div>
      </section>

      {/* 4. GALERI FAVORIT & TERLARIS — Photo-Dominant Editorial Lookbook */}
      {galleryMenus.length > 0 && (
        <section className="border-t border-[#d3c3ad] bg-[#fbf7f0] py-20 md:py-28">
          <div className="editorial-container">
            <Reveal variant="up">
              <SectionIntro
                eyebrow="Paling Sering Dipesan"
                title="Favorit dari meja bar hari ini."
                description="Klik foto untuk melihat detail varian Hot/Cold dan tambahkan langsung ke pesananmu."
                linkLabel="Lihat semua 74 menu"
                linkTo="/menu"
              />
            </Reveal>

            <div className="mt-14 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
              {galleryMenus.map((menu, idx) => (
                <Reveal key={menu.id} variant="up" delay={idx * 70}>
                  <article className="group flex flex-col">
                    <div
                      onClick={() => setSelectedMenu(menu)}
                      className="image-frame aspect-[4/5] cursor-pointer bg-[#e6dac6]"
                    >
                      <ImageWithFallback
                        src={getMenuImage(menu)}
                        alt={`Foto ${menu.name}`}
                        aspectRatio="h-full w-full"
                        fallbackLabel={menu.name}
                        className="h-full transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-[1.06]"
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#1a110c]/45 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                      />
                      {menu.isBestSeller && (
                        <span className="absolute left-0 top-4 bg-[#1a110c] px-3 py-1 text-[0.6rem] font-bold uppercase tracking-[0.18em] text-[#fbf7f0]">
                          Terlaris
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedMenu(menu);
                        }}
                        className="absolute bottom-4 right-4 inline-flex h-11 w-11 items-center justify-center bg-[#fbf7f0] text-[#1a110c] shadow-sm transition-all duration-300 ease-[var(--ease-spring)] group-hover:scale-105 group-hover:bg-[#b5451d] group-hover:text-[#fbf7f0] active:scale-95"
                        aria-label={`Tambah ${menu.name} ke pesanan`}
                      >
                        <Plus className="h-4 w-4 transition-transform duration-300 group-hover:rotate-90" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="mt-5 flex items-baseline justify-between gap-4 border-b border-[#d3c3ad] pb-4">
                      <div className="min-w-0">
                        <p className="text-[0.62rem] font-bold uppercase tracking-[0.18em] text-[#38533b]">
                          {menu.category}
                        </p>
                        <button
                          type="button"
                          onClick={() => setSelectedMenu(menu)}
                          className="mt-1.5 text-left font-serif text-2xl font-medium leading-tight text-[#1a110c] transition-colors duration-300 hover:text-[#b5451d]"
                        >
                          {menu.name}
                        </button>
                      </div>
                      <span className="shrink-0 font-serif text-lg font-medium text-[#b5451d]">
                        {formatRupiah(menu.price)}
                      </span>
                    </div>

                    {menu.description && (
                      <p className="mt-3 line-clamp-2 text-sm leading-6 text-[#594d44]">
                        {menu.description}
                      </p>
                    )}
                  </article>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 5. CARA PESAN & HIMAR DELIVERY — High-Contrast Architectural Index */}
      <section className="bg-[#1a110c] py-20 text-[#fbf7f0] md:py-28">
        <div className="editorial-container">
          <Reveal variant="up" className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="editorial-kicker text-[#e08b65]">
                <span className="h-px w-7 bg-[#e08b65]" aria-hidden="true" />
                Pesan Tanpa Antre
              </p>
              <h2 className="mt-4 max-w-2xl text-4xl font-medium leading-[0.96] tracking-[-0.04em] text-[#fbf7f0] md:text-6xl">
                Dari layar ponsel ke{' '}
                <em className="font-normal italic text-[#e08b65]">meja bar</em> dalam tiga langkah.
              </h2>
            </div>
            <Link
              to="/menu"
              className="group inline-flex min-h-11 w-fit items-center gap-3 border-b border-[#e08b65] pb-1.5 text-xs font-bold uppercase tracking-[0.16em] text-[#fbf7f0] transition-all duration-300 hover:gap-4 hover:text-[#e08b65]"
            >
              Mulai pesan sekarang
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
            </Link>
          </Reveal>

          <div className="mt-14 grid divide-y divide-[#f3ece0]/15 border-y border-[#f3ece0]/15 md:grid-cols-3 md:divide-x md:divide-y-0">
            {orderGuide.map((step, idx) => (
              <Reveal
                key={step.num}
                variant="up"
                delay={idx * 90}
                className="group relative flex flex-col justify-between gap-10 py-10 transition-colors duration-300 before:absolute before:inset-x-0 before:top-0 before:h-[2px] before:origin-left before:scale-x-0 before:bg-[#e08b65] before:transition-transform before:duration-500 before:ease-[var(--ease-out-expo)] hover:bg-[#fbf7f0]/[0.025] hover:before:scale-x-100 md:px-8 md:first:pl-0 md:last:pr-0"
              >
                <div className="flex items-baseline justify-between">
                  <span className="font-serif text-5xl font-light text-[#e08b65] transition-transform duration-300 group-hover:translate-x-1 md:text-6xl">
                    {step.num}
                  </span>
                  <span className="text-[0.62rem] font-bold uppercase tracking-[0.18em] text-[#f3ece0]/45">
                    {step.kicker}
                  </span>
                </div>
                <div>
                  <h3 className="text-2xl font-medium leading-tight text-[#fbf7f0] md:text-3xl">
                    {step.title}
                  </h3>
                  <p className="mt-4 text-sm leading-7 text-[#f3ece0]/68">{step.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 6. LINI RASA — Magazine Table of Contents */}
      <section className="border-b border-[#d3c3ad] bg-[#e6dac6] py-20 md:py-28">
        <div className="editorial-container grid gap-10 lg:grid-cols-[0.72fr_1.28fr] lg:items-start lg:gap-16">
          <Reveal variant="up" className="lg:sticky lg:top-28">
            <p className="editorial-kicker text-[#b5451d]">
              <span className="h-px w-6 bg-[#b5451d]" aria-hidden="true" />
              Daftar Isi Rasa
            </p>
            <h2 className="mt-4 max-w-sm text-4xl font-medium leading-[0.96] tracking-[-0.04em] text-[#1a110c] md:text-5xl">
              Pilih sesuai{' '}
              <em className="font-normal italic">suasana hati.</em>
            </h2>
            <p className="mt-5 max-w-xs text-sm leading-7 text-[#594d44]">
              Setiap kategori terbuka penuh dengan pilihan varian panas, dingin, dan camilan pendamping.
            </p>
          </Reveal>

          <nav
            className="divide-y divide-[#1a110c]/18 border-y border-[#1a110c]/18"
            aria-label="Kategori menu"
          >
            {flavorIndex.map(({ num, label, category, cue }, idx) => (
              <Reveal key={category} variant="up" delay={idx * 65}>
                <Link
                  to={`/menu?category=${encodeURIComponent(category)}`}
                  className="-mx-3 flex flex-col justify-between gap-2 px-3 py-6 transition-all duration-300 ease-[var(--ease-out-quart)] hover:bg-[#1a110c]/[0.045] hover:pl-6 sm:flex-row sm:items-baseline sm:gap-6 md:py-7 group"
                >
                  <div className="flex items-baseline gap-5">
                    <span className="text-xs font-bold tracking-[0.16em] text-[#b5451d]">
                      {num}
                    </span>
                    <span className="font-serif text-3xl font-medium tracking-[-0.03em] text-[#1a110c] transition-colors duration-300 group-hover:text-[#b5451d] md:text-4xl">
                      {label}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 pl-9 sm:pl-0">
                    <span className="text-xs text-[#594d44] md:text-sm">{cue}</span>
                    <ArrowUpRight
                      className="h-4 w-4 shrink-0 text-[#1a110c]/40 transition-all duration-300 group-hover:translate-x-1 group-hover:-translate-y-1 group-hover:text-[#b5451d]"
                      aria-hidden="true"
                    />
                  </div>
                </Link>
              </Reveal>
            ))}
          </nav>
        </div>
      </section>

      {/* 7. AGENDA HIMAR — Events Spread */}
      <section className="section-space bg-[#f3ece0]">
        <div className="editorial-container">
          <Reveal variant="up">
            <SectionIntro
              eyebrow="Agenda Himar"
              title="Pertemuan kecil yang membuat kedai hidup."
              description="Dari panggung akustik akhir pekan sampai sesi berbagi komunitas kopi di Garut."
              linkLabel="Lihat semua jadwal"
              linkTo="/events"
            />
          </Reveal>

          <div className="mt-12">
            {eventError ? (
              <ErrorMessage message={eventError} onRetry={fetchUpcomingEvents} />
            ) : loadingEvents ? (
              <div className="grid gap-6 md:grid-cols-3">
                <EventCardSkeleton />
                <EventCardSkeleton />
                <EventCardSkeleton />
              </div>
            ) : upcomingEvents.length === 0 ? (
              <EmptyState
                title="Belum ada event mendatang"
                description="Jadwal baru akan muncul di sini setelah dipublikasikan dari panel admin."
                action={<Link className="editorial-link" to="/events">Buka halaman event</Link>}
              />
            ) : (
              <div className="grid gap-8 md:grid-cols-[1.22fr_0.78fr]">
                <Reveal variant="up">
                  <EventCard event={upcomingEvents[0]} featured />
                </Reveal>
                <div className="grid content-start gap-6">
                  {upcomingEvents.slice(1).map((event, idx) => (
                    <Reveal key={event.id} variant="up" delay={(idx + 1) * 90}>
                      <EventCard event={event} compact />
                    </Reveal>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 8. KUNJUNGI */}
      <div id="kunjungi" className="scroll-mt-24">
        <VisitPanel />
      </div>

      <MenuDetailModal menu={selectedMenu} onClose={() => setSelectedMenu(null)} />
    </div>
  );
}
