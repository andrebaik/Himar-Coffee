import React from 'react';
import ImageWithFallback from '../../components/ImageWithFallback.jsx';
import { formatRupiah } from '../../lib/format.js';
import { getMenuImage } from '../../lib/media.js';

/**
 * Clean 3-column Square Product Grid matching home-3.html (Our Shop).
 * Uses dedicated .craft-shop-* classes so legacy WooCommerce float rules never break the grid.
 */
export default function CraftShopGrid({ menus, onSelectMenu }) {
  return (
    <div className="craft-shop-grid-wrap">
      <ul className="craft-shop-products">
        {menus.map((menu, index) => (
          <li
            key={menu.id}
            className="craft-shop-item smoove"
            style={{ transitionDelay: `${(index % 3) * 90}ms` }}
          >
            <div
              role="button"
              tabIndex={0}
              onClick={() => onSelectMenu(menu)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  onSelectMenu(menu);
                }
              }}
              className="craft-shop-media"
              aria-label={`Lihat detail ${menu.name}`}
            >
              {menu.isBestSeller && <span className="craft-shop-bestseller">Terlaris</span>}

              <div className="craft-shop-thumb">
                <ImageWithFallback
                  src={getMenuImage(menu)}
                  alt={`Foto ${menu.name}`}
                  aspectRatio="h-full w-full"
                  fallbackLabel={menu.name}
                  fallback="emblem"
                />
              </div>
            </div>

            <div className="craft-shop-body">
              <button
                type="button"
                onClick={() => onSelectMenu(menu)}
                className="craft-shop-title-btn"
              >
                <h3 className="craft-shop-title">{menu.name}</h3>
              </button>

              <span className="craft-shop-price">{formatRupiah(menu.price)}</span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
