import React from 'react';
import { Link } from 'react-router-dom';
import { MessageCircle, Navigation } from 'lucide-react';
import OpenStatus from '../components/OpenStatus.jsx';
import HoursList from '../components/HoursList.jsx';
import { STORE, MAPS_URL, MAPS_EMBED_URL, WHATSAPP_URL, SOCIALS } from '../lib/store.js';


export default function Visit() {
  return (
    <div className="wrap pb-[var(--section-space)] pt-8 md:pt-14">
      <h1 className="display text-[clamp(3rem,9vw,6rem)]">Kunjungi</h1>

      <div className="mt-10 grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-14">
        <div>
          <dl className="divide-y divide-line border-y border-line">
            <div className="py-6">
              <dt className="text-sm text-husk">Alamat</dt>
              <dd className="headline mt-2 text-2xl">{STORE.street}</dd>
              <dd className="mt-1 text-foam/75">{STORE.area}, {STORE.region}</dd>
            </div>
            <div className="py-6">
              <dt className="text-sm text-husk">Jam buka</dt>
              <dd className="headline mt-2 text-xl md:text-2xl">
                <HoursList timeClassName="text-sand" />
              </dd>
              <dd className="mt-2">
                <OpenStatus />
              </dd>
            </div>
            <div className="py-6">
              <dt className="text-sm text-husk">Ikuti kami</dt>
              <dd className="mt-2 flex flex-wrap gap-x-6 gap-y-2">
                {SOCIALS.map((s) => (
                  <a key={s.name} href={s.url} target="_blank" rel="noopener noreferrer" className="link-night min-h-11 inline-flex items-center gap-2">
                    {s.name} <span className="inline-block text-husk">{s.handle}</span>
                  </a>
                ))}
              </dd>
            </div>
            <div className="py-6">
              <dt className="text-sm text-husk">Datang rombongan?</dt>
              <dd className="mt-2 leading-7 text-foam/75">
                Kabari barista dulu lewat WhatsApp supaya meja untuk kawananmu bisa disiapkan.
              </dd>
            </div>
          </dl>

          <div className="mt-8 flex flex-wrap gap-3">
            <a href={MAPS_URL} target="_blank" rel="noopener noreferrer" className="btn-sand">
              <Navigation className="h-4 w-4" aria-hidden="true" />
              Buka rute
            </a>
            <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="btn-ghost">
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              WhatsApp barista
            </a>
          </div>
        </div>

        {/* Peta diberi filter gelap supaya menyatu dengan tema malam */}
        <div className="overflow-hidden rounded-[var(--radius-sheet)] border border-line bg-crema">
          <iframe
            title="Peta lokasi Himar Coffee Garut"
            src={MAPS_EMBED_URL}
            className="aspect-[4/3] h-full min-h-[22rem] w-full [filter:invert(0.92)_hue-rotate(180deg)_sepia(0.25)_saturate(0.8)]"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
          />
        </div>
      </div>

      <section className="mt-[var(--section-space)] flex flex-col gap-6 rounded-[var(--radius-sheet)] bg-crema p-6 md:flex-row md:items-center md:justify-between md:p-10">
        <h2 className="headline max-w-[18ch] text-[clamp(1.8rem,4vw,2.75rem)]">Sudah di jalan? Pesan dulu, tinggal ambil.</h2>
        <Link to="/menu" className="btn-sand min-h-14 shrink-0 px-8 text-lg">
          Pesan sekarang
        </Link>
      </section>
    </div>
  );
}
