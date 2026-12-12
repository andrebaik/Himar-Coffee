import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ImageWithFallback from '../../components/ImageWithFallback.jsx';

function openBaristaChat() {
  document.getElementById('himar-chat-toggle')?.click();
}

const HERO_SLIDES = [
  {
    id: 'slide-1',
    title: 'Kopi pelan untuk sore di Garut.',
    isPrimaryH1: true,
    description:
      'Racikan kopi signature, makanan hangat, dan ruang duduk yang tenang di jantung Garut Kota — nikmati di meja bar atau pesan langsung dari ponsel.',
    imageSrc: '/images/himar-hero-brew.jpg',
    imageAlt: 'Suasana seduh kopi hangat di Himar Coffee Garut',
  },
  {
    id: 'slide-2',
    title: 'Dua gelas yang jadi wajah Himar.',
    isPrimaryH1: false,
    description:
      'Racikan signature khas kami. Dalam layanan Himar Delivery, setiap menu Signature Coffee dihitung 2× untuk memenuhi syarat minimum pesanan.',
    imageSrc: '/images/himar-editorial-1.jpg',
    imageAlt: 'Fig. 01 — Ruang Seduh Himar',
  },
];

const SLIDE_DURATION = 5500;
const LOADER_DURATION = 3000;

/**
 * Memoized Craft Parallax Slider matching home-3.html Screenshot 7.
 * Clean full-bleed hero with bold bebas_neuebold title, short copy, outlined buttons, and bottom torn-cream edge.
 * React satu-satunya penggerak slide: data-widget_type sengaja tidak dipasang agar plugin jQuery tema tidak ikut memutar.
 */
const HomeHeroSlider = React.memo(function HomeHeroSlider() {
  const [{ active, previous, direction }, setSlide] = useState({
    active: 0,
    previous: null,
    direction: 1,
  });

  const goToSlide = (index) => {
    setSlide((prev) =>
      index === prev.active
        ? prev
        : { active: index, previous: prev.active, direction: index > prev.active ? 1 : -1 }
    );
  };

  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return undefined;

    // Slide pertama baru terlihat setelah loading screen selesai
    const loaderDelay = document.getElementById('himar-loader') ? LOADER_DURATION : 0;
    const timer = window.setTimeout(() => {
      setSlide((prev) => ({
        active: (prev.active + 1) % HERO_SLIDES.length,
        previous: prev.active,
        direction: 1,
      }));
    }, SLIDE_DURATION + loaderDelay);

    return () => window.clearTimeout(timer);
  }, [active]);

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
                >
                  <div className="elementor-widget-container">
                    <div
                      className="slider-parallax-wrapper craft-hero-slider"
                      style={{ '--slide-direction': direction }}
                    >
                      <div className="slider_parallax_inner">
                        <div className="slider_parallax_slides">
                          {HERO_SLIDES.map((slide, index) => (
                            <div
                              key={slide.id}
                              className={`slide is-loaded ${index === active ? 'is-active' : ''} ${
                                index === active && previous !== null ? 'is-entering' : ''
                              } ${index === previous ? 'is-leaving' : ''}`}
                              aria-hidden={index !== active}
                            >
                              <div className="slide-content align-left">
                                <div className="standard-wrapper craft-hero-standard-wrapper">
                                  <div className="caption craft-hero-caption">
                                    <div className="title">
                                      {slide.isPrimaryH1 ? (
                                        <h1 className="craft-hero-heading">{slide.title}</h1>
                                      ) : (
                                        <h2 className="craft-hero-heading">{slide.title}</h2>
                                      )}
                                    </div>

                                    <div className="text craft-hero-text">{slide.description}</div>

                                    <div className="craft-hero-actions">
                                      <Link to="/menu" className="button">
                                        Lihat Katalog &amp; Pesan
                                      </Link>
                                      <button
                                        type="button"
                                        onClick={openBaristaChat}
                                        className="button"
                                      >
                                        Tanya Barista AI
                                      </button>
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
                              className={`item ${index === active ? 'is-active' : ''}`}
                              role="button"
                              tabIndex={0}
                              aria-label={`Tampilkan slide ${index + 1}`}
                              aria-selected={index === active}
                              onClick={() => goToSlide(index)}
                              onKeyDown={(event) => {
                                if (event.key === 'Enter' || event.key === ' ') {
                                  event.preventDefault();
                                  goToSlide(index);
                                }
                              }}
                            >
                              <span className="icon">{index + 1}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="craft-brush-edge is-bottom-cream" aria-hidden="true" />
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
