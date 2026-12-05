import React, { useEffect, useRef, useState } from 'react';
import { X, Plus, Minus, ShoppingBag } from 'lucide-react';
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

  const extraPrice = selectedVariant?.extra_price || 0;
  const unitPrice = menu.price + extraPrice;
  const totalPrice = unitPrice * quantity;

  const handleAddToCart = () => {
    addToCart(menu, selectedVariant, quantity);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#281a13]/65 p-0 md:items-center md:p-6" role="presentation">
      <button type="button" className="absolute inset-0 cursor-default" onClick={onClose} aria-label="Tutup detail menu" />

      <div
        ref={dialogRef}
        className="relative z-10 grid max-h-[94dvh] w-full overflow-y-auto border border-[#1a110c]/20 bg-[#fbf7f0] shadow-[0_24px_70px_rgba(26,17,12,0.28)] md:max-w-4xl md:grid-cols-[0.95fr_1.05fr]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="menu-detail-title"
        tabIndex={-1}
      >
        <div className="image-frame min-h-[16rem] bg-[#e6dac6] md:min-h-full">
          <ImageWithFallback
            src={getMenuImage(menu)}
            alt={`Foto ${menu.name}`}
            aspectRatio="h-full w-full"
            fallbackLabel="Foto menu belum tersedia"
            className="h-full"
          />
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            className="absolute right-4 top-4 inline-flex min-h-11 min-w-11 items-center justify-center bg-[#1a110c] text-[#fbf7f0] transition hover:bg-[#b5451d]"
            aria-label="Tutup detail menu"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex min-h-0 flex-col">
          <div className="flex-1 space-y-8 overflow-y-auto p-6 md:p-10">
            <div>
              <p className="text-[0.65rem] font-bold uppercase tracking-[0.2em] text-[#38533b]">{menu.category}</p>
              <div className="mt-3 flex items-start justify-between gap-5">
                <h2 id="menu-detail-title" className="max-w-md text-4xl font-medium leading-[0.95] text-[#1a110c] md:text-5xl">{menu.name}</h2>
                <span className="pt-1 font-serif text-xl font-medium text-[#b5451d]">{formatRupiah(menu.price)}</span>
              </div>
              {menu.description && <p className="mt-5 max-w-lg text-sm leading-7 text-[#594d44]">{menu.description}</p>}
            </div>

            {variants.length > 0 && (
              <fieldset>
                <legend className="mb-3 text-xs font-bold uppercase tracking-[0.12em] text-[#281a13]">Pilih varian</legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {variants.map((variant) => {
                    const isSelected = selectedVariant?.name === variant.name;
                    return (
                      <button
                        key={variant.name}
                        type="button"
                        onClick={() => setSelectedVariant(variant)}
                        className={`flex min-h-12 items-center justify-between border px-4 text-left text-sm transition ${
                          isSelected ? 'border-[#b5532c] bg-[#eee5d8] text-[#b5532c]' : 'border-[#ded2c1] text-[#281a13] hover:border-[#b5532c]'
                        }`}
                        aria-pressed={isSelected}
                      >
                        <span>{variant.name}</span>
                        {variant.extra_price > 0 && <span className="text-xs text-[#6b625b]">+{formatRupiah(variant.extra_price)}</span>}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            )}

            <div>
              <span className="mb-3 block text-xs font-bold uppercase tracking-[0.12em] text-[#281a13]">Jumlah</span>
              <div className="flex items-center gap-5">
                <div className="flex min-h-12 items-center border border-[#281a13]">
                  <button
                    type="button"
                    onClick={() => setQuantity((value) => Math.max(1, value - 1))}
                    className="inline-flex min-h-11 min-w-11 items-center justify-center text-[#281a13] transition hover:bg-[#eee5d8]"
                    aria-label="Kurangi jumlah"
                  >
                    <Minus className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <span className="min-w-10 text-center text-sm font-semibold" aria-live="polite">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity((value) => Math.min(50, value + 1))}
                    className="inline-flex min-h-11 min-w-11 items-center justify-center text-[#281a13] transition hover:bg-[#eee5d8]"
                    aria-label="Tambah jumlah"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                <p className="text-sm text-[#6b625b]">Total sementara <strong className="text-[#281a13]">{formatRupiah(totalPrice)}</strong></p>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-4 border-t border-[#d3c3ad] bg-[#f3ece0] p-5 sm:flex-row sm:items-center sm:justify-between md:p-7">
            <div>
              <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-[#594d44]">Total pesanan</p>
              <p className="mt-1 font-serif text-2xl font-medium text-[#b5451d]">{formatRupiah(totalPrice)}</p>
            </div>
            <button
              type="button"
              onClick={handleAddToCart}
              className="inline-flex min-h-12 items-center justify-center gap-2.5 bg-[#b5451d] px-6 text-xs font-bold uppercase tracking-[0.14em] text-[#fbf7f0] transition hover:bg-[#873012]"
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              Tambah ke pesanan
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
