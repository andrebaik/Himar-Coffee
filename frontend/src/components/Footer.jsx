import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Clock3, MapPin, MessageCircle } from 'lucide-react';

const whatsappUrl = 'https://wa.me/62895620019593';
const mapsUrl = 'https://www.google.com/maps/search/?api=1&query=Himar+Coffee+Garut';

export default function Footer() {
  return (
    <footer className="relative overflow-hidden bg-espresso text-cream">
      <div
        className="pointer-events-none absolute -right-32 -top-40 h-96 w-96 rounded-full bg-terracotta/20 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-48 -left-24 h-96 w-96 rounded-full bg-sage/20 blur-3xl"
        aria-hidden="true"
      />

      <div className="site-container relative py-14 md:py-20">
        <div className="grid gap-12 md:grid-cols-[1.4fr_0.6fr_0.8fr]">
          <div className="max-w-md">
            <Link to="/" className="inline-flex items-center gap-3">
              <span className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-espresso p-1.5 sm:h-[4.5rem] sm:w-[4.5rem]">
                <img src="/logo-himar-mark.png" alt="" className="h-full w-full object-contain" />
              </span>
              <img src="/logo-himar-wordmark.png" alt="Himar Coffee" className="h-auto w-48 object-contain" />
            </Link>
            <p className="mt-5 text-sm leading-7 text-cream/65">
              Kedai kopi di Garut untuk minum pelan, bertemu teman, dan pulang membawa
              cerita yang baik.
            </p>
            <div className="mt-6 flex flex-wrap gap-2.5">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-light btn-sm"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                WhatsApp barista
              </a>
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-sm border-cream/25 bg-transparent text-cream hover:bg-cream/10"
              >
                <MapPin className="h-4 w-4" aria-hidden="true" />
                Lihat lokasi
              </a>
            </div>
          </div>

          <div>
            <h2 className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-cream/45">
              Jelajah
            </h2>
            <nav className="mt-5 grid gap-3 text-sm" aria-label="Navigasi footer">
              {[
                { label: 'Menu', to: '/menu' },
                { label: 'Event', to: '/events' },
                { label: 'Kunjungi', to: '/kunjungi' },
                { label: 'Checkout', to: '/checkout' },
              ].map((item) => (
                <Link
                  key={item.to}
                  className="group inline-flex w-fit items-center gap-1.5 text-cream/70 transition hover:text-cream"
                  to={item.to}
                >
                  {item.label}
                  <ArrowUpRight className="h-3.5 w-3.5 opacity-0 transition group-hover:opacity-100" aria-hidden="true" />
                </Link>
              ))}
            </nav>
          </div>

          <div>
            <h2 className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-cream/45">
              Mampir
            </h2>
            <div className="mt-5 grid gap-4 text-sm text-cream/70">
              <p className="flex gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-terracotta" aria-hidden="true" />
                <span>
                  Jl. Patriot No. 12
                  <br />
                  Tarogong Kidul, Garut
                </span>
              </p>
              <p className="flex gap-3">
                <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-terracotta" aria-hidden="true" />
                <span>
                  Senin–Minggu
                  <br />
                  10.00–22.00 WIB
                </span>
              </p>
              <Link
                className="mt-1 w-fit text-xs text-cream/40 transition hover:text-cream"
                to="/admin/login"
              >
                Portal admin
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-cream/10">
        <div className="site-container flex flex-col gap-2 py-5 text-xs text-cream/40 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Himar Coffee Garut</p>
          <p>Dibuat untuk kopi yang dinikmati pelan-pelan.</p>
        </div>
      </div>
    </footer>
  );
}
