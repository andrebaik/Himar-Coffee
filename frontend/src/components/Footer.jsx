import React from 'react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer id="footer-wrapper">
      <div data-elementor-type="wp-post" data-elementor-id="3725" className="elementor custom-css-style">
        <div className="elementor-inner">
          <div className="elementor-section-wrap">
            {/* Upper Charcoal Section (#1e1d19) — Brand, Navigation & Contact */}
            <section
              className="craft-footer-story elementor-section elementor-top-section elementor-element"
              data-element_type="section"
            >
              <div className="craft-footer-inner">
                <div className="craft-footer-grid">
                  <div className="smoove" data-minwidth="768" data-offset="15%">
                    <Link to="/" className="craft-footer-brand-link">
                      <img
                        src="/logo/himar-logo.webp"
                        alt="Logo Himar Coffee Garut"
                        className="craft-footer-brand-logo"
                        loading="lazy"
                      />
                      <div>
                        <p className="craft-footer-brand-title">Himar Coffee</p>
                        <p className="craft-footer-brand-sub">Tarogong Kidul · Garut</p>
                      </div>
                    </Link>
                    <p className="craft-footer-desc">
                      Kedai kopi di Garut untuk minum pelan, bertemu teman, dan pulang membawa cerita yang baik.
                    </p>
                  </div>

                  <div className="smoove" data-minwidth="768" data-offset="15%">
                    <h2 className="craft-footer-heading">Daftar Isi</h2>
                    <nav className="craft-footer-links" aria-label="Navigasi footer">
                      <Link to="/">Beranda</Link>
                      <Link to="/menu">Katalog Menu</Link>
                      <Link to="/events">Agenda Event</Link>
                      <Link to="/kunjungi">Kunjungi Kedai</Link>
                    </nav>
                  </div>

                  <div className="smoove" data-minwidth="768" data-offset="15%">
                    <h2 className="craft-footer-heading">Kedai &amp; Kontak</h2>
                    <div className="craft-footer-links craft-footer-contact">
                      <p>
                        Jl. Patriot No. 12
                        <br />
                        Tarogong Kidul, Garut
                      </p>
                      <a
                        className="craft-footer-wa"
                        href="https://wa.me/62895620019593"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        WhatsApp barista
                      </a>
                      <Link className="craft-footer-admin-link" to="/admin/login">
                        Portal admin
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Lower Pure Black Copyright Bar (#000000) */}
            <section
              className="craft-footer-bottom elementor-section elementor-top-section elementor-element"
              data-element_type="section"
            >
              <div className="craft-footer-bottom-inner">
                <p>© {new Date().getFullYear()} Himar Coffee Garut</p>
                <p>Buka Setiap Hari · 10.00–22.00 WIB</p>
              </div>
            </section>
          </div>
        </div>
      </div>
    </footer>
  );
}
