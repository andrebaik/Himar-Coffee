import React from 'react';
import { Plus } from 'lucide-react';
import ImageWithFallback from '../../components/ImageWithFallback.jsx';
import { formatRupiah } from '../../lib/format.js';
import { getMenuImage } from '../../lib/media.js';

/**
 * Craft Food Menu Item (menu.html craftcoffee-food-menu style).
 * Uses a compact 76x76 slot so low-res API photos (67–237px) never pixelate and missing photos display a cream block.
 */
export default function MenuCard({ menu, onSelect }) {
  const isAvailable = menu.is_available !== false;
  const isSignature = menu.category === 'Signature Coffee';
  const isFeatured = Boolean(menu.is_featured);
  const hasTopBar = isFeatured || isSignature || !isAvailable;

  const handleOpen = () => {
    if (isAvailable) {
      onSelect(menu);
    }
  };

  return (
    <article
      onClick={handleOpen}
      className={`food-menu-grid-wrapper craft-food-item ${
        hasTopBar ? 'food-menu-highlight is-highlighted' : ''
      } ${isAvailable ? 'is-clickable' : 'is-unavailable'}`}
    >
      {hasTopBar && (
        <div className="food-menu-content-highlight-holder craft-food-highlight-bar">
          <span>
            {isFeatured && isSignature
              ? 'Unggulan · Signature 2×'
              : isFeatured
                ? 'Unggulan'
                : isSignature
                  ? 'Signature 2×'
                  : menu.category}
          </span>
          {!isAvailable && <span className="is-soldout">Habis</span>}
        </div>
      )}

      <div className="craft-food-row">
        <div className="craft-food-thumb">
          <ImageWithFallback
            src={getMenuImage(menu)}
            alt={`Foto ${menu.name}`}
            aspectRatio="h-full w-full"
            fallbackLabel="Foto menu belum tersedia"
            fallback="emblem"
          />
        </div>

        <div className="craft-food-main">
          <div className="craft-food-top-line">
            <button
              type="button"
              disabled={!isAvailable}
              onClick={(event) => {
                event.stopPropagation();
                handleOpen();
              }}
              className="craft-food-title-btn"
            >
              <h3 className="food-menu-title craft-food-title">{menu.name}</h3>
            </button>

            <span className="craft-food-dots" aria-hidden="true" />

            <span className="craft-food-price">{formatRupiah(menu.price)}</span>
          </div>

          <div className="craft-food-bottom-line">
            <div className="craft-food-meta">
              <p className="craft-food-cat">{menu.category}</p>
              {menu.description && <p className="craft-food-desc">{menu.description}</p>}
            </div>

            {isAvailable && (
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  onSelect(menu);
                }}
                className="craft-food-add-btn"
                aria-label={`Tambah ${menu.name} ke pesanan`}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
