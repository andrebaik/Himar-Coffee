import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import ImageWithFallback from '../../components/ImageWithFallback.jsx';

function openBaristaChat() {
  document.getElementById('himar-chat-toggle')?.click();
}

const HERO_SLIDES = [
  {
    id: 'slide-1',
    kicker: 'Edisi Kedai Kopi Priangan',
    statusBadge: 'Sedang Menyeduh · 10.00–22.00 WIB',
    title: 'Kopi pelan untuk sore di Garut.',
    isPrimaryH1: true,
    description:
      'Racikan kopi signature, makanan hangat, dan ruang duduk yang tenang di jantung Tarogong Kidul — nikmati di meja bar atau pesan langsung dari ponsel.',
    imageSrc: '/images/himar-hero-brew.jpg',
    imageAlt: 'Suasana seduh kopi hangat di Himar Coffee Garut',
    locationLine: '7°12′S 107°54′E · Jl. Patriot No. 12 · Tarogong Kidul · Garut',
    hoursLine: 'Buka Setiap Hari · 10.00–22.00 WIB',
  },
  {
    id: 'slide-2',
    kicker: 'Fig. 01 — Ruang Seduh Himar',
    statusBadge: 'Tarogong Kidul, Garut',
    title: 'Dua gelas yang jadi wajah Himar.',
    isPrimaryH1: false,
    description:
      'Racikan signature khas kami. Dalam layanan Himar Delivery, setiap menu Signature Coffee dihitung 2× untuk memenuhi syarat minimum pesanan.',
    imageSrc: '/images/himar-editorial-1.jpg',
    imageAlt: 'Fig. 01 — Ruang Seduh Himar',
    locationLine: 'Jl. Patriot No. 12 · Tarogong Kidul · Garut',
    hoursLine: 'Buka Setiap Hari · 10.00–22.00 WIB',
  },
];

/**
 * Memoized Craft Parallax Slider (home-3.html block 1: craftcoffee-slider-parallax).
 * Rendered once with a fixed key so Craft's jQuery/TweenMax DOM mutations never collide with React re-renders.
 */
const HomeHeroSlider = React.memo(function HomeHeroSlider() {
  return (
    <section
      className="elementor-section elementor-top-section elementor-element elementor-element-66684fd elementor-section-full_width elementor-section-height-default"
      data-id="66684fd"
      data-element_type="section"
    >
      <div className="elementor-container elementor-column-gap-no">
        <div className="elementor-row">
          <div
            className="elementor-column elementor-col-100 elementor-top-column elementor-element elementor-element-8788954"
            data-id="8788954"
            data-element_type="column"
          >
            <div className="elementor-column-wrap elementor-element-populated">
              <div className="elementor-widget-wrap">
                <div
                  className="elementor-element elementor-element-8c2164d elementor-widget elementor-widget-craftcoffee-slider-parallax"
                  data-id="8c2164d"
                  data-element_type="widget"
                  data-widget_type="craftcoffee-slider-parallax.default"
                >
                  <div className="elementor-widget-container">
                    <div
                      className="slider-parallax-wrapper craft-hero-slider"
                      data-autoplay="5000"
                      data-pagination="1"
                      data-navigation="0"
                    >
                      <div className="slider_parallax_inner">
                        <div className="slider_parallax_slides">
                          {HERO_SLIDES.map((slide, index) => (
                            <div
                              key={slide.id}
                              className={`slide ${index === 0 ? 'is-active' : ''}`}
                            >
                              <div className="slide-content align-left">
                                <div className="standard-wrapper craft-hero-standard-wrapper">
                                  <div className="caption craft-hero-caption">
                                    <div className="craft-hero-kicker-row">
                                      <span className="craft-hero-kicker">{slide.kicker}</span>
                                      <span className="craft-hero-live-pill">
                                        <span className="craft-hero-live-dot" aria-hidden="true" />
                                        {slide.statusBadge}
                                      </span>
                                    </div>

                                    <div className="title">
                                      {slide.isPrimaryH1 ? (
                                        <h1 className="craft-hero-heading">{slide.title}</h1>
                                      ) : (
                                        <h2 className="craft-hero-heading">{slide.title}</h2>
                                      )}
                                    </div>

                                    <div className="text craft-hero-text">{slide.description}</div>

                                    <div className="craft-hero-actions">
                                      <Link to="/menu" className="button craft-hero-btn-solid">
                                        <span>Lihat Katalog &amp; Pesan</span>
                                        <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                                      </Link>
                                      <button
                                        type="button"
                                        onClick={openBaristaChat}
                                        className="button craft-hero-btn-outline"
                                      >
                                        <span>Tanya Barista AI</span>
                                        <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                                      </button>
                                    </div>

                                    <div className="craft-hero-facts">
                                      <div className="craft-hero-fact">
                                        <span className="craft-hero-fact-label">Koleksi</span>
                                        <span className="craft-hero-fact-value">74+ Sajian</span>
                                      </div>
                                      <div className="craft-hero-fact">
                                        <span className="craft-hero-fact-label">Pembayaran</span>
                                        <span className="craft-hero-fact-value">QRIS &amp; E-Wallet</span>
                                      </div>
                                      <div className="craft-hero-fact">
                                        <span className="craft-hero-fact-label">Pengantaran</span>
                                        <span className="craft-hero-fact-value craft-hero-fact-accent">
                                          Himar Delivery
                                        </span>
                                      </div>
                                    </div>

                                    <div className="craft-hero-subbar">
                                      <span>{slide.locationLine}</span>
                                      <span>{slide.hoursLine}</span>
                                    </div>
                                  </div>
                                </div>
                              </div>

                              <div className="image-container">
                                <ImageWithFallback
                                  src={slide.imageSrc}
                                  alt={slide.imageAlt}
                                  loading="eager"
                                  aspectRatio="h-full w-full"
                                  fallbackLabel="Ruang Seduh Himar Coffee Garut"
                                  className="image"
                                />
                              </div>
                            </div>
                          ))}
                        </div>

                        <div className="pagination" role="tablist" aria-label="Slide beranda">
                          {HERO_SLIDES.map((slide, index) => (
                            <div
                              key={slide.id}
                              className={`item ${index === 0 ? 'is-active' : ''}`}
                              role="button"
                              tabIndex={0}
                              aria-label={`Tampilkan slide ${index + 1}`}
                              onKeyDown={(event) => {
                                if (event.key === 'Enter' || event.key === ' ') {
                                  event.preventDefault();
                                  event.currentTarget.click();
                                }
                              }}
                            >
                              <span className="icon">{index + 1}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
});

export default HomeHeroSlider;
