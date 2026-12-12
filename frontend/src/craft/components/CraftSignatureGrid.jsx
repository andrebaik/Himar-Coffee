import React, { useState } from 'react';
import { formatRupiah } from '../../lib/format.js';
import { getMenuImage } from '../../lib/media.js';

const FALLBACK_BACKGROUNDS = [
  '/images/himar-hero-brew.jpg',
  '/images/himar-editorial-1.jpg',
  '/images/himar-editorial-2.jpg',
];

/**
 * 3-Column Tall Portrait Cards matching home-3.html Screenshot 4 (COFFEE / BAKERY / BREAKFAST style),
 * populated with Signature Coffee menu items from the API (Decision K3).
 */
export default function CraftSignatureGrid({ menus, onSelectMenu }) {
  // Foto produk yang gagal dimuat kembali ke foto suasana
  const [failedIds, setFailedIds] = useState(() => new Set());

  return (
    <div className="craft-signature-grid">
      {menus.map((menu, index) => {
        const bgPhoto = FALLBACK_BACKGROUNDS[index % FALLBACK_BACKGROUNDS.length];
        const menuImg = failedIds.has(menu.id) ? null : getMenuImage(menu);
        const description =
          menu.description ||
          'Racikan khas Himar Coffee Garut yang dibuat segar untuk dinikmati pelan.';

        return (
          <div
            key={menu.id}
            role="button"
            tabIndex={0}
            onClick={() => onSelectMenu(menu)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                onSelectMenu(menu);
              }
            }}
            aria-label={`Pesan menu ${menu.name}`}
            className={`craft-portrait-card smoove ${menuImg ? 'has-product-photo' : ''}`}
            data-delay={String(100 + (index % 3) * 120)}
            data-minwidth="769"
            data-offset="15%"
          >
            <div className="craft-portrait-bg" aria-hidden="true">
              <img
                src={menuImg || bgPhoto}
                alt=""
                loading="lazy"
                onError={() => {
                  if (menuImg) setFailedIds((prev) => new Set(prev).add(menu.id));
                }}
              />
            </div>
            <div className="craft-portrait-scrim" aria-hidden="true" />

            <div className="craft-portrait-inner-border">
              <div className="craft-portrait-bottom">
                <span className="craft-portrait-top-tag">{menu.category} · 2×</span>
                <h3 className="craft-portrait-title">{menu.name}</h3>
                <p className="craft-portrait-price">{formatRupiah(menu.price)}</p>
                <p className="craft-portrait-desc">{description}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
