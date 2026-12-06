import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Clock3, MapPin, MessageCircle, Navigation } from 'lucide-react';
import ImageWithFallback from '../components/ImageWithFallback.jsx';

const whatsappUrl = 'https://wa.me/62895620019593';
const mapsUrl = 'https://www.google.com/maps/search/?api=1&query=Himar+Coffee+Garut';
const mapsEmbedUrl = 'https://www.google.com/maps?q=Himar%20Coffee%20Garut&output=embed';

const visitImage =
  'https://images.unsplash.com/photo-1445116572660-236099ec97a0?auto=format&fit=crop&w=1200&q=85';

export default function Visit() {
  return (
    <div>
      <section className="relative overflow-hidden pb-14 pt-10 md:pb-20 md:pt-16">
        <div
          className="pointer-events-none absolute -right-24 top-0 h-80 w-80 rounded-full bg-terracotta/10 blur-3xl"
          aria-hidden="true"
        />
        <div className="site-container relative grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
          <div>
            <span className="eyebrow">Kunjungi Himar</span>
            <h1 className="display-title text-balance mt-5 text-[clamp(2.5rem,5.5vw,4.6rem)]">
              Mampir, duduk, dan minum pelan.
            </h1>
            <p className="mt-5 max-w-xl text-sm leading-7 text-muted md:text-base">
              Kami ada di Tarogong Kidul, Garut. Buka setiap hari dari pagi sampai
              malam — cocok untuk bekerja, bertemu teman, atau pulang pelan-pelan.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary"
              >
                <Navigation className="h-4 w-4" aria-hidden="true" />
                Buka rute
              </a>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-outline"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                Tanya barista
              </a>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-[2rem] border border-line bg-cream-deep shadow-lift">
            <ImageWithFallback
              src={visitImage}
              alt="Suasana ruang kedai kopi"
              aspectRatio="aspect-[4/3]"
              fallbackLabel="Foto suasana Himar"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-espresso/55 via-transparent to-transparent" />
            <div className="glass absolute bottom-4 left-4 right-4 flex items-center gap-3 rounded-2xl p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sage text-white">
                <Clock3 className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold text-espresso">Buka setiap hari</p>
                <p className="text-xs text-muted">10.00–22.00 WIB · Tarogong Kidul</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="pb-16 md:pb-24">
        <div className="site-container grid gap-4 md:grid-cols-3">
          <div className="card p-6">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-terracotta/10 text-terracotta">
              <MapPin className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="mt-5 font-display text-xl text-espresso">Alamat</h2>
            <p className="mt-2 text-sm leading-7 text-muted">
              Jl. Patriot No. 12
              <br />
              Tarogong Kidul, Garut, Jawa Barat
            </p>
            <a
              className="link-arrow mt-4"
              href={mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Lihat di Google Maps
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>

          <div className="card p-6">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sage/15 text-sage">
              <Clock3 className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="mt-5 font-display text-xl text-espresso">Jam buka</h2>
            <p className="mt-2 text-sm leading-7 text-muted">
              Senin sampai Minggu
              <br />
              10.00 sampai 22.00 WIB
            </p>
            <p className="mt-4 text-xs leading-5 text-muted">
              Datang lebih awal di akhir pekan untuk mendapat tempat duduk favorit.
            </p>
          </div>

          <div className="card p-6">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-espresso text-cream">
              <MessageCircle className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="mt-5 font-display text-xl text-espresso">Sebelum datang</h2>
            <p className="mt-2 text-sm leading-7 text-muted">
              Untuk rombongan besar atau acara, hubungi barista lebih dulu agar
              tempat duduk bisa kami siapkan.
            </p>
            <a
              className="link-arrow mt-4"
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              WhatsApp barista
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>

      <section className="pb-16 md:pb-24">
        <div className="site-container">
          <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <span className="eyebrow">Peta</span>
              <h2 className="section-title mt-5">Temukan kami di peta.</h2>
            </div>
            <a
              className="btn btn-outline btn-sm w-fit"
              href={mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Buka aplikasi peta
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
          <div className="overflow-hidden rounded-[2rem] border border-line bg-surface p-2 shadow-soft">
            <div className="overflow-hidden rounded-[1.6rem]">
              <iframe
                title="Peta lokasi Himar Coffee Garut"
                src={mapsEmbedUrl}
                className="h-[22rem] w-full border-0 md:h-[28rem]"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      </section>

      <section className="pb-20 md:pb-28">
        <div className="site-container">
          <div className="relative overflow-hidden rounded-[2.25rem] bg-espresso px-6 py-12 text-cream md:px-12 md:py-14">
            <div
              className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-terracotta/25 blur-3xl"
              aria-hidden="true"
            />
            <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
              <div>
                <span className="eyebrow eyebrow-light">Sudah di jalan?</span>
                <h2 className="mt-4 max-w-xl font-display text-3xl leading-tight text-cream md:text-4xl">
                  Lihat menu dulu, pesan saat sampai.
                </h2>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <Link to="/menu" className="btn btn-light">
                  Lihat menu
                </Link>
                <Link
                  to="/events"
                  className="btn border-cream/25 bg-transparent text-cream hover:bg-cream/10"
                >
                  Agenda Himar
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
