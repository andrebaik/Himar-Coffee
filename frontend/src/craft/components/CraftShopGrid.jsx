import React from 'react';
import { Plus } from 'lucide-react';
import ImageWithFallback from '../../components/ImageWithFallback.jsx';
import { formatRupiah } from '../../lib/format.js';
import { getMenuImage } from '../../lib/media.js';

/**
 * Craft WooCommerce Product Grid (home-3.html block 5: craftcoffee-woocommerce-grid).
 * Displays bestsellers & favorites excluding Signature Coffee items.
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
                        aspectRatio="h-[156px] w-[156px]"
                        fallbackLabel={menu.name}
                      />
                    </div>
                  </div>

                  <div className="craft-shop-body">
                    <p className="craft-shop-cat">{menu.category}</p>

                    <button
                      type="button"
                      onClick={() => onSelectMenu(menu)}
                      className="craft-shop-title-btn"
                    >
                      <h3 className="woocommerce-loop-product__title">{menu.name}</h3>
                    </button>

                    <span className="price craft-shop-price">{formatRupiah(menu.price)}</span>

                    {menu.description && <p className="craft-shop-desc">{menu.description}</p>}

                    <button
                      type="button"
                      onClick={() => onSelectMenu(menu)}
                      className="button add_to_cart_button craft-shop-btn"
                      aria-label={`Tambah ${menu.name} ke pesanan`}
                    >
                      <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Pesan menu ini</span>
                    </button>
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
