import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, Minus, Plus, ShoppingBag, Star, X } from 'lucide-react';
import ImageWithFallback from '../../components/ImageWithFallback.jsx';
import { formatRupiah } from '../../lib/format.js';
import { getMenuImage } from '../../lib/media.js';
import { useCart } from '../cart/CartContext.jsx';

export default function MenuDetailModal({ menu, onClose }) {
  const { addToCart } = useCart();
  const dialogRef = useRef(null);
  const closeButtonRef = useRef(null);
  const variants = Array.isArray(menu?.variants) ? menu.variants : [];
  const [selectedVariant, setSelectedVariant] = useState(variants.length > 0 ? variants[0] : null);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (!menu) return undefined;

    closeButtonRef.current?.focus();
    document.body.classList.add('overlay-open');

    const closeOnEscape = (event) => {
      if (event.key === 'Escape') onClose();
    };

    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('keydown', closeOnEscape);
      document.body.classList.remove('overlay-open');
    };
  }, [menu, onClose]);

  if (!menu) return null;

  const isAvailable = menu.is_available !== false;
  const isSignature = menu.category === 'Signature Coffee';
  const extraPrice = selectedVariant?.extra_price || 0;
  const unitPrice = menu.price + extraPrice;
  const totalPrice = unitPrice * quantity;

  const handleAddToCart = () => {
    if (!isAvailable) return;
    addToCart(menu, selectedVariant, quantity);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-espresso/55 p-0 backdrop-blur-sm md:items-center md:p-6"
      role="presentation"
    >
      <button type="button" className="absolute inset-0 cursor-default" onClick={onClose} aria-label="Tutup detail menu" />

      <div
        ref={dialogRef}
        className="relative z-10 grid max-h-[94dvh] w-full overflow-y-auto rounded-t-[2rem] border border-line bg-surface shadow-lift md:max-w-4xl md:grid-cols-[0.92fr_1.08fr] md:rounded-[2rem] md:overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="menu-detail-title"
        tabIndex={-1}
      >
        <div className="relative min-h-[15rem] overflow-hidden md:min-h-full">
          <ImageWithFallback
            src={getMenuImage(menu)}
            alt={`Visual ${menu.name}`}
            aspectRatio="h-full w-full"
            fallbackLabel="Foto menu belum tersedia"
            className="h-full min-h-[15rem] md:min-h-full"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-espresso/45 via-transparent to-transparent md:bg-gradient-to-r" />
          <div className="absolute left-4 top-4 flex flex-wrap gap-2">
            {isSignature && (
              <span className="badge badge-accent shadow-soft">
                <Star className="h-3 w-3" aria-hidden="true" />
                Signature
              </span>
            )}
            {!isAvailable && <span className="badge badge-dark">Sedang habis</span>}
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-surface/90 text-espresso shadow-soft backdrop-blur transition hover:bg-terracotta hover:text-white"
            aria-label="Tutup detail menu"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex min-h-0 flex-col">
          <div className="flex-1 space-y-7 overflow-y-auto p-6 md:p-9">
            <div>
              <span className="text-[0.66rem] font-semibold uppercase tracking-[0.16em] text-sage">
                {menu.category}
              </span>
              <div className="mt-3 flex items-start justify-between gap-5">
                <h2 id="menu-detail-title" className="text-balance max-w-md font-display text-3xl leading-[1.02] text-espresso md:text-4xl">
                  {menu.name}
                </h2>
                <span className="shrink-0 rounded-full bg-cream-deep px-3 py-1.5 text-sm font-semibold text-espresso">
                  {formatRupiah(menu.price)}
                </span>
              </div>
              {menu.description && (
                <p className="mt-4 max-w-lg text-sm leading-7 text-muted">{menu.description}</p>
              )}
            </div>

            {variants.length > 0 && (
              <fieldset>
                <legend className="mb-3 text-[0.72rem] font-semibold uppercase tracking-[0.12em] text-espresso">
                  Pilih varian
                </legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {variants.map((variant) => {
                    const isSelected = selectedVariant?.name === variant.name;
                    return (
                      <button
                        key={variant.name}
                        type="button"
                        onClick={() => setSelectedVariant(variant)}
                        className={`flex min-h-12 items-center justify-between gap-3 rounded-2xl border px-4 text-left text-sm transition ${
                          isSelected
                            ? 'border-terracotta bg-terracotta/10 text-espresso shadow-soft'
                            : 'border-line bg-cream/40 text-espresso-soft hover:border-espresso/25'
                        }`}
                        aria-pressed={isSelected}
                      >
                        <span className="font-medium">{variant.name}</span>
                        {variant.extra_price > 0 && (
                          <span className="text-xs text-muted">+{formatRupiah(variant.extra_price)}</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            )}

            <div>
              <span className="mb-3 block text-[0.72rem] font-semibold uppercase tracking-[0.12em] text-espresso">
                Jumlah
              </span>
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center rounded-full border border-line bg-cream/50 p-1">
                  <button
                    type="button"
                    onClick={() => setQuantity((value) => Math.max(1, value - 1))}
                    className="flex h-9 w-9 items-center justify-center rounded-full text-espresso transition hover:bg-surface"
                    aria-label="Kurangi jumlah"
                  >
                    <Minus className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <span className="min-w-9 text-center text-sm font-semibold tabular-nums" aria-live="polite">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((value) => Math.min(50, value + 1))}
                    className="flex h-9 w-9 items-center justify-center rounded-full text-espresso transition hover:bg-surface"
                    aria-label="Tambah jumlah"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                <p className="text-sm text-muted">
                  Total sementara{' '}
                  <strong className="font-semibold text-espresso">{formatRupiah(totalPrice)}</strong>
                </p>
              </div>
            </div>

            {!isAvailable && (
              <div className="flex items-start gap-3 rounded-2xl border border-terracotta/25 bg-terracotta/5 p-4 text-sm leading-6 text-espresso-soft">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-terracotta" aria-hidden="true" />
                <p>Menu ini sedang tidak tersedia. Silakan pilih menu lain atau cek kembali nanti.</p>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-4 border-t border-line bg-cream/60 p-5 sm:flex-row sm:items-center sm:justify-between md:p-6">
            <div>
              <p className="text-[0.66rem] uppercase tracking-[0.14em] text-muted">Total pesanan</p>
              <p className="mt-1 font-display text-2xl text-terracotta">{formatRupiah(totalPrice)}</p>
            </div>
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={!isAvailable}
              className="btn btn-primary"
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              {isAvailable ? 'Tambah ke pesanan' : 'Sedang habis'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
