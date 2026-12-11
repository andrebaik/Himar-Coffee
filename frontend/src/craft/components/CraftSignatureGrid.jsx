import React from 'react';
import { Star } from 'lucide-react';
import ImageWithFallback from '../../components/ImageWithFallback.jsx';
import { formatRupiah } from '../../lib/format.js';
import { getMenuImage } from '../../lib/media.js';

/**
 * Craft Service Grid adapted for Signature Coffee API items (Decision K3 & PRD Section 5.2 Block 4).
 * Uses small framed thumbnail slots so 67–237px Supabase photos never pixelate, and cream block fallback when empty (K8).
 */
export default function CraftSignatureGrid({ menus, onSelectMenu }) {
  return (
    <div
      className="elementor-element elementor-element-e6db2d6 elementor-widget elementor-widget-craftcoffee-service-grid"
      data-id="e6db2d6"
      data-element_type="widget"
      data-widget_type="craftcoffee-service-grid.default"
    >
      <div className="elementor-widget-container">
        <div className="service-grid-container">
          <div className="craft-signature-grid" data-cols="3">
            {menus.map((menu, index) => {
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
                  className="service-grid-wrapper craft-signature-card smoove"
                  data-delay={String(120 + (index % 3) * 120)}
                  data-minwidth="769"
                  data-offset="15%"
                >
                  <div className="inner-wrap">
                    <div className="inner-wrap-border">
                      <div className="overflow-inner craft-signature-overflow">
                        <div className="header-wrap craft-signature-header">
                          <div className="craft-signature-thumb">
                            <ImageWithFallback
                              src={getMenuImage(menu)}
                              alt={`Foto menu ${menu.name}`}
                              aspectRatio="h-[92px] w-[92px]"
                              fallbackLabel={menu.name}
                            />
                          </div>

                          <span className="craft-signature-badge">
                            <Star className="h-3 w-3 shrink-0" aria-hidden="true" />
                            <span>{menu.category} · 2×</span>
                          </span>

                          <h3 className="service craft-signature-title">{menu.name}</h3>
                          <p className="craft-signature-price">{formatRupiah(menu.price)}</p>
                        </div>

                        <div className="hover-content craft-signature-hover">
                          <p className="craft-signature-desc">{description}</p>
                          <span className="craft-signature-cta">Pesan menu ini</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
