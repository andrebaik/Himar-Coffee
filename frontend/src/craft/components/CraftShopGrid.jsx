import React from 'react';
import ImageWithFallback from '../../components/ImageWithFallback.jsx';
import { formatRupiah } from '../../lib/format.js';
import { getMenuImage } from '../../lib/media.js';

/**
 * Clean 3-column Square Product Grid matching home-3.html Screenshot 1 (Our Shop).
 */
export default function CraftShopGrid({ menus, onSelectMenu }) {
  return (
    <div
      className="elementor-element elementor-element-357fd3e elementor-widget elementor-widget-craftcoffee-woocommerce-grid"
      data-id="357fd3e"
      data-element_type="widget"
      data-widget_type="craftcoffee-woocommerce-grid.default"
    >
      <div className="elementor-widget-container">
        <div className="woocommerce-grid-container">
          <div className="woocommerce columns-3">
            <ul className="products columns-3 craft-shop-products">
              {menus.map((menu) => (
                <li
                  key={menu.id}
                  className="product type-product status-publish instock craft-shop-item smoove"
                  data-minwidth="769"
                  data-offset="15%"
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
                      />
                    </div>
                  </div>

                  <div className="craft-shop-body">
                    <button
                      type="button"
                      onClick={() => onSelectMenu(menu)}
                      className="craft-shop-title-btn"
                    >
                      <h3 className="woocommerce-loop-product__title">{menu.name}</h3>
                    </button>

                    <span className="price craft-shop-price">{formatRupiah(menu.price)}</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
