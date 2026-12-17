import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Coffee, HeartHandshake, MapPin, Sparkles } from 'lucide-react';
import ImageWithFallback from '../components/ImageWithFallback.jsx';

const PILLARS = [
  {
    icon: Coffee,
    num: '01',
    kicker: 'Biji Kopi Nusantara',
    title: 'Racikan Harian Segar',
    body: 'Setiap espresso, manual brew, hingga menu Signature seperti The Lost Sheep dan Merry Gloss diseduh segar dari biji kopi pilihan petani lokal Jawa Barat dan Nusantara.',
  },
  {
    icon: HeartHandshake,
    num: '02',
    kicker: 'UMKM Lokal Garut',
    title: 'Tumbuh Bersama Warga',
    body: 'Lahir sebagai usaha kedai kopi independen di Garut Kota, Himar Coffee berkolaborasi dengan pelaku kreatif, komunitas musik, dan pemasok lokal Garut.',
  },
  {
    icon: Sparkles,
    num: '03',
    kicker: 'Pesan Mudah & Ramah',
    title: 'Dari Bar ke Ponselmu',
    body: 'Selain ruang duduk yang hangat untuk bekerja dan bercengkerama, kami menghadirkan katalog digital, Barista AI, serta layanan Pickup dan Himar Delivery.',
  },
];

const MILESTONES = [
  { label: 'Lokasi Kedai', value: 'Jl. Ahmad Yani No. 202, Garut Kota' },
  { label: 'Jam Seduh', value: 'Setiap Hari · 10.00 – 23.00 WIB' },
  { label: 'Ragam Menu', value: '70+ Racikan Kopi, Non-Kopi & Hidangan' },
  { label: 'Layanan', value: 'Dine-In, Pickup & Himar Delivery' },
];

export default function TentangKami() {
  return (
    <div className="craft-about-page">
      {/* 1. Dark Hero Banner matching Craft inner pages */}
      <section className="craft-page-hero is-events-hero">
        <div className="craft-page-hero-overlay" aria-hidden="true" />
        <div className="craft-page-hero-inner">
          <span className="craft-script-kicker">Profil UMKM · Garut Kota</span>
          <h1 className="craft-display-heading is-light">Tentang Himar Coffee.</h1>
          <p className="craft-page-hero-lead">
            Kedai kopi UMKM asal Garut yang merawat ritme seduh pelan, racikan signature jujur,
            dan ruang duduk hangat untuk semua orang.
          </p>
        </div>
      </section>

      {/* 2. Cerita Profil UMKM */}
      <section className="craft-story-section">
        <div className="craft-home-container">
          <div className="craft-hairline-v" aria-hidden="true" />

          <div className="craft-story-top-heading smoove">
            <span className="craft-script-kicker">Cerita Kami</span>
            <h2 className="craft-display-heading">UMKM Kopi Garut</h2>
          </div>

          <div className="craft-story-grid">
            <div className="craft-story-media-wrap smoove">
              <div className="craft-story-media-frame">
                <ImageWithFallback
                  src="/images/himar-editorial-2.jpg"
                  alt="Suasana kedai UMKM Himar Coffee Garut"
                  aspectRatio="aspect-[4/3]"
                  fallbackLabel="Himar Coffee Garut"
                />
              </div>
              <div className="craft-story-floating-word">Himar UMKM</div>
            </div>

            <div className="smoove" style={{ transitionDelay: '120ms' }}>
              <div className="craft-story-about-head">
                <span className="craft-story-about-line" aria-hidden="true" />
                <h3 className="craft-story-about-title">Akar &amp; Filosofi Seduh</h3>
              </div>

              <p className="craft-story-manifesto">
                Berawal dari kecintaan terhadap kopi seduh tangan dan suasana sore Garut yang sejuk,{' '}
                <strong>Himar Coffee</strong> tumbuh sebagai UMKM kuliner independen di{' '}
                <strong>Jl. Ahmad Yani No. 202, Garut Kota</strong>.
              </p>

              <p className="craft-story-address" style={{ marginTop: '18px', lineHeight: 1.8 }}>
                Kami percaya kedai kopi bukan sekadar tempat mengambil minuman cepat, melainkan
                ruang singgah bagi mahasiswa, pekerja kreatif, keluarga, dan komunitas lokal Garut.
                Dari racikan ikonik seperti <em>The Lost Sheep</em> dan <em>Merry Gloss</em>{' '}
                hingga sajian hangat pendamping obrolan, setiap detail diracik dengan standar rasa
                yang konsisten dan harga yang tetap bersahabat.
              </p>

              <div
                style={{
                  marginTop: '28px',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: '14px',
                }}
              >
                {MILESTONES.map((item) => (
                  <div
                    key={item.label}
                    style={{
                      border: '1px solid rgba(0,0,0,0.18)',
                      padding: '14px 16px',
                      backgroundColor: '#ffffff',
                    }}
                  >
                    <p
                      style={{
                        fontFamily: 'var(--craft-font-display)',
                        fontSize: '15px',
                        letterSpacing: '1.2px',
                        textTransform: 'uppercase',
                        color: 'var(--craft-accent-dark)',
                      }}
                    >
                      {item.label}
                    </p>
                    <p
                      style={{
                        marginTop: '4px',
                        fontSize: '14px',
                        fontWeight: 500,
                        color: 'var(--craft-black)',
                      }}
                    >
                      {item.value}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Tiga Pilar UMKM Himar */}
      <section
        style={{
          padding: 'clamp(40px, 9.4vw, 72px) 0 clamp(44px, 11vw, 84px)',
          backgroundColor: 'var(--craft-bg-subtle)',
          borderTop: '1px solid rgba(0,0,0,0.12)',
          borderBottom: '1px solid rgba(0,0,0,0.12)',
        }}
      >
        <div className="craft-home-container">
          <div className="craft-section-head-split smoove" style={{ marginBottom: 'clamp(24px, 5.3vw, 40px)' }}>
            <div>
              <span className="craft-script-kicker">Nilai Utama</span>
              <h2 className="craft-display-heading">Mengapa Himar Ada</h2>
            </div>
            <Link to="/menu" className="craft-btn-solid">
              Jelajahi Menu Kami
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: 'clamp(14px, 3.2vw, 24px)',
            }}
          >
            {PILLARS.map((pillar, index) => {
              const Icon = pillar.icon;
              return (
                <article
                  key={pillar.num}
                  className="smoove"
                  style={{
                    backgroundColor: '#fffbf2',
                    border: '1px solid rgba(0,0,0,0.2)',
                    padding: 'clamp(20px, 3.7vw, 28px)',
                    transitionDelay: `${index * 100}ms`,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: '18px',
                    }}
                  >
                    <span
                      style={{
                        fontFamily: 'var(--craft-font-display)',
                        fontSize: 'clamp(26px, 4.2vw, 32px)',
                        color: 'var(--craft-accent-dark)',
                        lineHeight: 1,
                      }}
                    >
                      {pillar.num}
                    </span>
                    <Icon className="h-6 w-6 text-black" aria-hidden="true" />
                  </div>
                  <p
                    style={{
                      fontFamily: 'var(--craft-font-script)',
                      fontSize: 'clamp(23px, 3.7vw, 28px)',
                      color: 'var(--craft-accent-dark)',
                      lineHeight: 1.1,
                    }}
                  >
                    {pillar.kicker}
                  </p>
                  <h3
                    style={{
                      marginTop: '6px',
                      fontFamily: 'var(--craft-font-display)',
                      fontSize: 'clamp(24px, 4vw, 30px)',
                      textTransform: 'uppercase',
                      letterSpacing: '0.8px',
                      color: 'var(--craft-black)',
                    }}
                  >
                    {pillar.title}
                  </h3>
                  <p
                    style={{
                      marginTop: '12px',
                      fontSize: '15px',
                      lineHeight: 1.75,
                      color: 'var(--craft-ink-soft)',
                    }}
                  >
                    {pillar.body}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. CTA Kunjungi Kedai */}
      <section style={{ padding: 'clamp(40px, 9.9vw, 76px) 0', backgroundColor: 'var(--craft-bg)' }}>
        <div className="craft-home-container">
          <div
            className="smoove"
            style={{
              backgroundColor: '#1e1d19',
              color: '#ffffff',
              padding: 'clamp(28px, 4vw, 52px)',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '24px',
            }}
          >
            <div style={{ maxWidth: '640px' }}>
              <span className="craft-script-kicker">Mampir ke Bar</span>
              <h2 className="craft-display-heading is-light" style={{ fontSize: 'max(clamp(28px, 7.5vw, 36px), min(4.5vw, 60px))' }}>
                Sampai Bertemu di Jl. Ahmad Yani No. 202
              </h2>
              <p style={{ marginTop: '12px', color: 'rgba(255,255,255,0.84)', lineHeight: 1.7 }}>
                Dukung UMKM kopi lokal Garut dengan datang langsung ke kedai atau memesan lewat
                katalog online kami.
              </p>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
              <Link to="/kunjungi" className="craft-btn-outline is-light">
                <MapPin className="h-4 w-4" aria-hidden="true" />
                Lokasi &amp; Jam Buka
              </Link>
              <Link to="/events" className="craft-btn-outline is-light">
                Lihat Agenda Event
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
