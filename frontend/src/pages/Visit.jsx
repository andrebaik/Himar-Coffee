import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Clock3, MapPin, MessageCircle, Navigation } from 'lucide-react';
import ImageWithFallback from '../components/ImageWithFallback.jsx';
import { useCraftPlugins } from '../craft/useCraftPlugins.js';

const whatsappUrl = 'https://wa.me/62895620019593';
const mapsUrl = 'https://www.google.com/maps/search/?api=1&query=Himar+Coffee+Garut';
const mapsEmbedUrl = 'https://www.google.com/maps?q=Himar%20Coffee%20Garut&output=embed';

const visitImage = '/images/himar-visit-cafe.jpg';

export default function Visit() {
  const visitScopeRef = useRef(null);

  useCraftPlugins('visit', {
    ready: true,
    scopeRef: visitScopeRef,
  });

  return (
    <div
      ref={visitScopeRef}
      data-elementor-type="wp-page"
      data-elementor-id="4106"
      className="elementor custom-css-style"
    >
      {/* Craft Parallax Dark Hero (contact-us-1.html 7817036) */}
      <section
        className="craft-page-hero is-visit-hero themegoods-parallax elementor-section elementor-top-section elementor-element"
        data-element_type="section"
      >
        <div className="craft-page-hero-overlay" aria-hidden="true" />
        <div className="craft-page-hero-inner">
          <div className="craft-page-hero-meta">
            <span>Tarogong Kidul · Garut</span>
            <span className="hidden md:inline">7°12′S 107°54′E · Jl. Patriot No. 12</span>
            <span className="craft-page-hero-meta-accent">Buka Setiap Hari · 10.00–22.00 WIB</span>
          </div>

          <div className="craft-page-hero-grid">
            <div className="smoove" data-minwidth="769" data-offset="15%">
              <span className="craft-script-kicker">Kunjungi Himar</span>
              <h1 className="craft-page-hero-title">Mampir, duduk, dan minum pelan.</h1>
            </div>

            <div className="craft-page-hero-aside smoove" data-minwidth="769" data-offset="15%">
              <p className="craft-page-hero-desc">
                Kami ada di Tarogong Kidul, Garut. Buka setiap hari dari pagi sampai malam — cocok untuk bekerja, bertemu teman, atau singgah sebentar di sela hari.
              </p>

              <div className="craft-page-hero-actions">
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="craft-btn-solid"
                >
                  <Navigation className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Buka rute</span>
                </a>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="craft-btn-outline is-light"
                >
                  <span>Tanya barista</span>
                  <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Contact-us-1.html Main Info Grid: Opening Hours, Dividers, Address, Group Booking, Photo */}
      <section className="craft-visit-page-main">
        <div className="craft-home-container">
          <div className="craft-contact-grid">
            {/* Left Column: Opening Hours + Address + Group Booking */}
            <div className="smoove" data-minwidth="769" data-offset="15%">
              <span className="craft-contact-kicker">02 / Jam Seduh</span>
              <h2 className="craft-contact-block-heading">Jam Buka</h2>

              <div className="craft-hours-table">
                <div className="craft-hours-row">
                  <span className="craft-hours-day flex items-center gap-2.5">
                    <Clock3 className="h-5 w-5 shrink-0 text-[#6f4e2a]" aria-hidden="true" />
                    Senin sampai Minggu
                  </span>
                  <span className="craft-hours-time">10.00 – 22.00 WIB</span>
                </div>
              </div>
              <p className="craft-contact-note">
                10.00 sampai 22.00 WIB · Pesanan online &amp; Himar Delivery aktif selama jam operasional.
              </p>

              <div className="craft-contact-divider" aria-hidden="true" />

              <div className="craft-contact-subgrid">
                <div>
                  <span className="craft-contact-kicker">01 / Alamat</span>
                  <h3 className="craft-contact-subheading flex items-center gap-2">
                    <MapPin className="h-5 w-5 shrink-0 text-[#6f4e2a]" aria-hidden="true" />
                    Jl. Patriot No. 12
                  </h3>
                  <p className="craft-contact-note">
                    Tarogong Kidul, Kabupaten Garut, Jawa Barat
                  </p>
                  <a
                    className="craft-inline-link mt-4"
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Lihat di Google Maps
                  </a>
                </div>

                <div>
                  <span className="craft-contact-kicker">03 / Reservasi &amp; Rombongan</span>
                  <h3 className="craft-contact-subheading flex items-center gap-2">
                    <MessageCircle className="h-5 w-5 shrink-0 text-[#6f4e2a]" aria-hidden="true" />
                    Hubungi sebelum datang
                  </h3>
                  <p className="craft-contact-note">
                    Untuk rombongan besar atau kegiatan komunitas, kabari barista lebih dulu agar area duduk bisa kami siapkan.
                  </p>
                  <a
                    className="craft-inline-link mt-4"
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    WhatsApp barista
                  </a>
                </div>
              </div>
            </div>

            {/* Right Column: Framed Space Photo */}
            <figure className="craft-contact-photo-card smoove" data-minwidth="769" data-offset="15%">
              <div className="bg-[#f3ecde]">
                <ImageWithFallback
                  src={visitImage}
                  alt="Suasana ruang duduk Himar Coffee Garut"
                  aspectRatio="aspect-[4/3]"
                  fallbackLabel="Foto suasana Himar Coffee"
                />
              </div>
              <figcaption className="craft-contact-photo-caption">
                <span>Fig. 02 — Ruang Duduk Himar</span>
                <span>Jl. Patriot No. 12</span>
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      {/* Embedded Map Section (contact-us-1.html dfa7f53) */}
      <section className="craft-map-section">
        <div className="craft-home-container">
          <div className="craft-section-head-split smoove" data-minwidth="769" data-offset="15%">
            <div>
              <span className="craft-script-kicker">Peta Lokasi</span>
              <h2 className="craft-display-heading">Temukan kami di Tarogong Kidul.</h2>
            </div>
            <a
              className="craft-inline-link"
              href={mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Buka aplikasi peta
            </a>
          </div>

          <div className="craft-map-frame smoove" data-minwidth="769" data-offset="15%">
            <iframe
              title="Peta lokasi Himar Coffee Garut"
              src={mapsEmbedUrl}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
          </div>
        </div>
      </section>

      {/* Closing CTA */}
      <section className="craft-visit-closing">
        <div className="craft-home-container">
          <div className="craft-visit-closing-inner smoove" data-minwidth="769" data-offset="15%">
            <div>
              <span className="craft-script-kicker">Sudah di jalan?</span>
              <h2 className="craft-display-heading is-light">
                Pesan sekarang, tinggal ambil saat sampai.
              </h2>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link to="/menu" className="craft-btn-solid">
                <span>Lihat katalog</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </Link>
              <Link to="/events" className="craft-btn-outline is-light">
                <span>Lihat jadwal event</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
