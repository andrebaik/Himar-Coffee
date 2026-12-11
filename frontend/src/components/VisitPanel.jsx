import React from 'react';
import { Link } from 'react-router-dom';
import { Clock3, MapPin, MessageCircle } from 'lucide-react';

const whatsappUrl = 'https://wa.me/62895620019593';

export default function VisitPanel() {
  return (
    <section className="craft-visit-panel">
      <div className="craft-home-container">
        <div className="craft-visit-box">
          <div className="craft-visit-copy smoove" data-minwidth="769" data-offset="15%">
            <span className="craft-script-kicker">Datang dan duduk</span>
            <h2 className="craft-visit-title">Sore yang lebih enak dimulai dari Himar.</h2>
            <p className="craft-visit-desc">
              Temui kami di Tarogong Kidul, Garut. Bawa teman, pilih tempat duduk, lalu biarkan barista menyiapkan minumanmu.
            </p>
          </div>

          <div className="craft-visit-meta smoove" data-minwidth="769" data-offset="15%">
            <div className="craft-visit-meta-row">
              <Clock3 className="craft-visit-icon" aria-hidden="true" />
              <div>
                <p className="craft-visit-meta-title">Senin sampai Minggu</p>
                <p className="craft-visit-meta-sub">10.00 sampai 22.00 WIB</p>
              </div>
            </div>

            <div className="craft-visit-meta-row">
              <MapPin className="craft-visit-icon" aria-hidden="true" />
              <div>
                <p className="craft-visit-meta-title">Jl. Patriot No. 12</p>
                <p className="craft-visit-meta-sub">Tarogong Kidul, Garut</p>
              </div>
            </div>

            <div className="craft-visit-actions">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="craft-btn-solid"
              >
                <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Tanya sebelum datang</span>
              </a>
              <Link to="/kunjungi" className="craft-btn-outline">
                <span>Detail kunjungan</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
