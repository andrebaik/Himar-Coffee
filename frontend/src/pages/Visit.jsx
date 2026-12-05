import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Clock3, MapPin, MessageCircle, Navigation } from 'lucide-react';
import ImageWithFallback from '../components/ImageWithFallback.jsx';

const whatsappUrl = 'https://wa.me/62895620019593';
const mapsUrl = 'https://www.google.com/maps/search/?api=1&query=Himar+Coffee+Garut';
const mapsEmbedUrl = 'https://www.google.com/maps?q=Himar%20Coffee%20Garut&output=embed';

const visitImage =
  'https://images.unsplash.com/photo-1445116572660-236099ec97a0?auto=format&fit=crop&w=1400&q=85';

export default function Visit() {
  return (
    <div>
      {/* Editorial Espresso Cover Band */}
      <section className="bg-[#1a110c] text-[#fbf7f0]">
        <div className="border-b border-[#f3ece0]/15">
          <div className="editorial-container flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3.5 text-[0.65rem] font-bold uppercase tracking-[0.2em] text-[#f3ece0]/62">
            <span>Tarogong Kidul · Garut</span>
            <span className="hidden md:inline">7°12′S 107°54′E · Jl. Patriot No. 12</span>
            <span className="text-[#e08b65]">Buka Setiap Hari · 10.00–22.00 WIB</span>
          </div>
        </div>

        <div className="editorial-container grid gap-10 py-14 md:py-20 lg:grid-cols-[1.15fr_0.85fr] lg:items-end">
          <div>
            <p className="editorial-kicker text-[#e08b65]">
              <span className="h-px w-7 bg-[#e08b65]" aria-hidden="true" />
              Kunjungi Himar
            </p>
            <h1 className="mt-5 max-w-2xl font-serif text-[clamp(2.6rem,5.8vw,4.8rem)] font-medium leading-[0.94] tracking-[-0.045em] text-[#fbf7f0]">
              Mampir, duduk, dan minum{' '}
              <em className="font-normal italic text-[#e08b65]">pelan.</em>
            </h1>
          </div>

          <div className="space-y-6 border-t border-[#f3ece0]/15 pt-6 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
            <p className="text-sm leading-7 text-[#f3ece0]/72">
              Kami ada di Tarogong Kidul, Garut. Buka setiap hari dari pagi sampai malam — cocok untuk bekerja, bertemu teman, atau singgah sebentar di sela hari.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-12 items-center gap-2.5 bg-[#b5451d] px-6 text-xs font-bold uppercase tracking-[0.14em] text-[#fbf7f0] transition hover:bg-[#cf5326]"
              >
                <Navigation className="h-4 w-4" aria-hidden="true" />
                Buka rute
              </a>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-12 items-center gap-2 border-b border-[#f3ece0]/45 pb-1 text-xs font-bold uppercase tracking-[0.14em] text-[#fbf7f0] transition hover:border-[#e08b65] hover:text-[#e08b65]"
              >
                Tanya barista
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Info & Space Photo Spread */}
      <section className="section-space bg-[#f3ece0]">
        <div className="editorial-container grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-start lg:gap-16">
          <div className="divide-y divide-[#d3c3ad] border-y border-[#d3c3ad]">
            <div className="flex gap-5 py-8">
              <MapPin className="mt-1 h-5 w-5 shrink-0 text-[#b5451d]" aria-hidden="true" />
              <div>
                <p className="text-[0.65rem] font-bold uppercase tracking-[0.2em] text-[#38533b]">
                  01 / Alamat
                </p>
                <h2 className="mt-2 text-2xl font-medium text-[#1a110c]">Jl. Patriot No. 12</h2>
                <p className="mt-2 text-sm leading-7 text-[#594d44]">
                  Tarogong Kidul, Kabupaten Garut, Jawa Barat
                </p>
                <a
                  className="editorial-link mt-4 inline-flex"
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Lihat di Google Maps
                </a>
              </div>
            </div>

            <div className="flex gap-5 py-8">
              <Clock3 className="mt-1 h-5 w-5 shrink-0 text-[#b5451d]" aria-hidden="true" />
              <div>
                <p className="text-[0.65rem] font-bold uppercase tracking-[0.2em] text-[#38533b]">
                  02 / Jam Seduh
                </p>
                <h2 className="mt-2 text-2xl font-medium text-[#1a110c]">Senin sampai Minggu</h2>
                <p className="mt-2 text-sm leading-7 text-[#594d44]">
                  10.00 sampai 22.00 WIB · Pesanan online &amp; Himar Delivery aktif selama jam operasional.
                </p>
              </div>
            </div>

            <div className="flex gap-5 py-8">
              <MessageCircle className="mt-1 h-5 w-5 shrink-0 text-[#b5451d]" aria-hidden="true" />
              <div>
                <p className="text-[0.65rem] font-bold uppercase tracking-[0.2em] text-[#38533b]">
                  03 / Reservasi &amp; Rombongan
                </p>
                <h2 className="mt-2 text-2xl font-medium text-[#1a110c]">Hubungi sebelum datang</h2>
                <p className="mt-2 text-sm leading-7 text-[#594d44]">
                  Untuk rombongan besar atau kegiatan komunitas, kabari barista lebih dulu agar area duduk bisa kami siapkan.
                </p>
                <a
                  className="editorial-link mt-4 inline-flex"
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  WhatsApp barista
                </a>
              </div>
            </div>
          </div>

          <figure className="border border-[#1a110c]/15 bg-[#fbf7f0]">
            <div className="image-frame aspect-[4/3] bg-[#e6dac6]">
              <ImageWithFallback
                src={visitImage}
                alt="Suasana ruang duduk Himar Coffee Garut"
                aspectRatio="aspect-[4/3]"
                fallbackLabel="Foto suasana Himar Coffee"
              />
            </div>
            <figcaption className="flex items-center justify-between gap-4 border-t border-[#d3c3ad] px-5 py-3.5 text-[0.65rem] font-bold uppercase tracking-[0.16em] text-[#594d44]">
              <span>Fig. 02 — Ruang Duduk Himar</span>
              <span>Jl. Patriot No. 12</span>
            </figcaption>
          </figure>
        </div>
      </section>

      {/* Peta */}
      <section className="border-t border-[#d3c3ad] bg-[#fbf7f0] py-20 md:py-24">
        <div className="editorial-container">
          <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <span className="eyebrow">Peta Lokasi</span>
              <h2 className="mt-4 text-4xl font-medium leading-[0.96] tracking-[-0.04em] text-[#1a110c] md:text-5xl">
                Temukan kami di <em className="font-normal italic">Tarogong Kidul.</em>
              </h2>
            </div>
            <a
              className="editorial-link"
              href={mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Buka aplikasi peta
            </a>
          </div>
          <div className="image-frame aspect-[4/3] w-full border border-[#1a110c]/15 md:aspect-[16/9]">
            <iframe
              title="Peta lokasi Himar Coffee Garut"
              src={mapsEmbedUrl}
              className="h-full w-full"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
          </div>
        </div>
      </section>

      {/* Closing CTA */}
      <section className="bg-[#38533b] text-[#fbf7f0]">
        <div className="editorial-container flex flex-col gap-8 py-16 md:flex-row md:items-center md:justify-between md:py-20">
          <div>
            <span className="eyebrow text-[#e5eedf]">Sudah di jalan?</span>
            <h2 className="mt-4 max-w-xl text-3xl font-medium leading-[1.02] md:text-5xl">
              Pesan sekarang, tinggal ambil saat sampai.
            </h2>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/menu"
              className="inline-flex min-h-12 items-center gap-2.5 bg-[#fbf7f0] px-6 text-xs font-bold uppercase tracking-[0.14em] text-[#1a110c] transition hover:bg-[#e5eedf]"
            >
              Lihat katalog
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/events"
              className="inline-flex min-h-12 items-center border border-[#fbf7f0]/50 px-6 text-xs font-bold uppercase tracking-[0.14em] text-[#fbf7f0] transition hover:bg-[#fbf7f0] hover:text-[#38533b]"
            >
              Lihat jadwal event
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
