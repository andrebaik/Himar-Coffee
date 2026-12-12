import React from 'react';
import { Link } from 'react-router-dom';
import { Clock3, MapPin, MessageCircle } from 'lucide-react';
import SocialLinks from './SocialLinks.jsx';
import { STORE_MAPS_URL } from '../lib/location.js';

/**
 * Craft Footer matching home-3.html Screenshot 8:
 * 1) 50/50 Charcoal History + Photo Split with circular emblem seal
 * 2) Pure Black 3-column bordered contact/hours/navigation box
 * 3) Bottom Pure Black centered copyright bar
 */
export default function Footer() {
  return (
    <footer id="footer-wrapper">
      <div data-elementor-type="wp-post" data-elementor-id="3725" className="elementor custom-css-style">
        <div className="elementor-inner">
          <div className="elementor-section-wrap">
            {/* Upper 50/50 Charcoal History + Photo Split (#1e1d19) */}
            <section
              className="craft-footer-split elementor-section elementor-top-section elementor-element"
              data-element_type="section"
            >
              <div className="craft-footer-split-copy smoove" data-minwidth="768" data-offset="15%">
                <h2 className="craft-footer-split-heading">History</h2>
                <p className="craft-footer-split-desc">
                  Kedai kopi di Garut untuk minum pelan, bertemu teman, dan pulang membawa cerita yang baik.
                </p>
                <p className="craft-footer-split-sig">Himar Coffee</p>
              </div>

              <div className="craft-footer-split-photo">
                <div className="craft-footer-seal">
                  <img
                    src="/logo/himar-emblem.webp"
                    alt="Logo Himar Coffee Garut"
                    loading="lazy"
                  />
                </div>
              </div>
            </section>

            {/* Middle Pure Black Bordered 3-Column Info Box */}
            <section
              className="craft-footer-black-box-wrap elementor-section elementor-top-section elementor-element"
              data-element_type="section"
            >
              <div className="craft-footer-boxed-grid">
                <div className="craft-footer-boxed-cell">
                  <div className="craft-footer-boxed-icon" aria-hidden="true">
                    <Clock3 className="h-5 w-5" />
                  </div>
                  <div className="craft-footer-boxed-text">
                    <p>Buka Setiap Hari</p>
                    <p>10.00–22.00 WIB</p>
                  </div>
                </div>

                <div className="craft-footer-boxed-cell">
                  <div className="craft-footer-boxed-icon" aria-hidden="true">
                    <MapPin className="h-5 w-5" />
                  </div>
                  <div className="craft-footer-boxed-text">
                    <a href={STORE_MAPS_URL} target="_blank" rel="noopener noreferrer">
                      Jl. Ahmad Yani No. 202
                    </a>
                    <p>Kota Wetan, Garut Kota</p>
                  </div>
                </div>

                <div className="craft-footer-boxed-cell">
                  <div className="craft-footer-boxed-icon" aria-hidden="true">
                    <MessageCircle className="h-5 w-5" />
                  </div>
                  <div className="craft-footer-boxed-text">
                    <a
                      href="https://wa.me/62895620019593"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      WhatsApp barista
                    </a>
                    <Link to="/admin/login">Portal admin</Link>
                  </div>
                </div>
              </div>
            </section>

            {/* Lower Pure Black Centered Copyright Bar */}
            <section
              className="craft-footer-bottom elementor-section elementor-top-section elementor-element"
              data-element_type="section"
            >
              <div className="craft-footer-bottom-inner" style={{ flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                <SocialLinks />
                <p>© {new Date().getFullYear()} Himar Coffee Garut</p>
              </div>
            </section>
          </div>
        </div>
      </div>
    </footer>
  );
}
