import React from 'react';
import { Link } from 'react-router-dom';
import HimarWordmark from './fx/HimarWordmark.jsx';
import HoursList from './HoursList.jsx';
import { STORE, WHATSAPP_URL, SOCIALS } from '../lib/store.js';


export default function Footer() {
  return (
    <footer className="relative overflow-hidden border-t border-line bg-roast-deep text-foam">
      <div className="wrap grid gap-12 pb-10 pt-16 md:grid-cols-[1.2fr_1fr_1fr] md:pt-20">
        <div className="max-w-xs space-y-4">
          <p className="headline text-2xl">Himar Coffee</p>
          <p className="text-sm leading-6 text-husk">
            Kedai kopi di Garut Kota. Racikan signature, makanan hangat, dan tempat duduk sampai malam.
          </p>
        </div>

        <nav aria-label="Navigasi footer" className="grid content-start gap-1 text-[0.95rem]">
          <Link className="link-night w-fit no-underline hover:underline" to="/beranda">Beranda</Link>
          <Link className="link-night w-fit no-underline hover:underline" to="/menu">Menu</Link>
          <Link className="link-night w-fit no-underline hover:underline" to="/events">Event</Link>
          <Link className="link-night w-fit no-underline hover:underline" to="/kunjungi">Kunjungi kedai</Link>
          <a className="link-night w-fit no-underline hover:underline" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
            WhatsApp barista
          </a>
          {SOCIALS.map((s) => (
            <a key={s.name} className="link-night inline-flex w-fit items-baseline gap-1.5 no-underline hover:underline" href={s.url} target="_blank" rel="noopener noreferrer">
              {s.name} <span className="inline-block text-sm text-husk">{s.handle}</span>
            </a>
          ))}
        </nav>

        <div className="space-y-2 text-sm text-husk">
          <p className="text-foam">{STORE.street}</p>
          <p>{STORE.area}</p>
          <p>{STORE.region}</p>
          <HoursList className="pt-2" />
          <Link to="/admin/login" className="inline-flex min-h-11 items-center text-husk/70 hover:text-foam">
            Masuk admin
          </Link>
        </div>
      </div>

      {/* Wordmark raksasa terpotong di dasar halaman */}
      <div aria-hidden="true" className="wrap -mb-[3%] select-none text-sand/[0.07]">
        <HimarWordmark className="w-full" title="" />
      </div>

      <div className="wrap flex flex-col gap-1 border-t border-line py-5 text-xs text-husk sm:flex-row sm:justify-between">
        <p>© {new Date().getFullYear()} Himar Coffee Garut</p>
      </div>
    </footer>
  );
}
