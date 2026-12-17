import React, { useEffect, useRef, useState } from 'react';
import { X, Plus, Minus, ShoppingBag } from 'lucide-react';
import ImageWithFallback from '../../components/ImageWithFallback.jsx';
import { usePresence } from '../../components/Motion.jsx';
import { formatRupiah } from '../../lib/format.js';
import { getMenuImage } from '../../lib/media.js';
import { flyToCart } from '../../lib/flyToCart.js';
import { useCart } from '../cart/CartContext.jsx';

export default function MenuDetailModal({ menu, onClose }) {
  const { addToCart } = useCart();
  const dialogRef = useRef(null);
  const closeButtonRef = useRef(null);
  const [cachedMenu, setCachedMenu] = useState(menu);
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [quantity, setQuantity] = useState(1);

  const { shouldRender, isEntered } = usePresence(Boolean(menu), 340);

  useEffect(() => {
    if (menu) {
      setCachedMenu(menu);
      const list = Array.isArray(menu.variants) ? menu.variants : [];
      setSelectedVariant(list.length > 0 ? list[0] : null);
      setQuantity(1);
    }
  }, [menu]);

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

  const activeMenu = menu || cachedMenu;
  if (!shouldRender || !activeMenu) return null;

  const variants = Array.isArray(activeMenu.variants) ? activeMenu.variants : [];
  const extraPrice = selectedVariant?.extra_price || 0;
  const unitPrice = activeMenu.price + extraPrice;
  const totalPrice = unitPrice * quantity;

  const handleAddToCart = (event) => {
    // Simpan pilihan sekarang: modal langsung ditutup sementara foto masih terbang
    const menuToAdd = activeMenu;
    const variantToAdd = selectedVariant;
    const quantityToAdd = quantity;
    flyToCart(event.currentTarget, getMenuImage(menuToAdd)).then(() => {
      addToCart(menuToAdd, variantToAdd, quantityToAdd);
    });
    onClose();
  };

  return (
    <div
      className="craft-ui-layer fixed inset-0 z-50 flex items-end justify-center p-0 md:items-center md:p-6"
      role="presentation"
    >
      <button
        type="button"
        className={`!bg-black/65 absolute inset-0 cursor-default backdrop-blur-[3px] transition-opacity duration-300 ${
          isEntered ? 'opacity-100' : 'opacity-0'
        }`}
        onClick={onClose}
        aria-label="Tutup detail menu"
      />

      <div
        ref={dialogRef}
        className={`relative z-10 grid max-h-[94dvh] w-full overflow-y-auto bg-[#fdf8f0] md:rounded-xl text-black shadow-[0_24px_70px_rgba(0,0,0,0.3)] transition-all duration-350 ease-[var(--ease-out-expo)] md:max-w-4xl md:grid-cols-[0.95fr_1.05fr] ${
          isEntered
            ? 'translate-y-0 opacity-100 md:scale-100'
            : 'translate-y-8 opacity-0 md:translate-y-5 md:scale-[0.96]'
        }`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="menu-detail-title"
        tabIndex={-1}
      >
        <div className="image-frame h-[clamp(11rem,54vw,20rem)] border-b border-black/15 bg-[#f3ecde] md:h-auto md:min-h-full md:border-b-0 md:border-r">
          <ImageWithFallback
            src={getMenuImage(activeMenu)}
            alt={`Foto ${activeMenu.name}`}
            aspectRatio="h-full w-full"
            fallbackLabel="Foto menu belum tersedia"
            fallback="emblem"
            className="h-full"
          />
        </div>

        <div className="flex min-h-0 flex-col">
          <div className="flex-1 space-y-6 overflow-y-auto p-5 md:space-y-8 md:p-10">
            <div>
              {/* Tombol tutup di pojok kanan atas panel, bukan di atas foto agar foto tidak tertutup */}
              <div className="flex items-start justify-between gap-4">
                <p className="pt-2 text-[0.65rem] font-bold uppercase tracking-[0.2em] text-[#6f4e2a] md:pt-1">
                  {activeMenu.category}
                </p>
                <button
                  ref={closeButtonRef}
                  type="button"
                  onClick={onClose}
                  className="craft-close-btn is-on-light -mr-2 -mt-2 md:-mr-5 md:-mt-5"
                  aria-label="Tutup detail menu"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
              <div className="mt-2 flex items-start justify-between gap-5">
                <h2
                  id="menu-detail-title"
                  className="max-w-md text-4xl uppercase leading-[0.98] text-black md:text-5xl"
                  style={{ fontFamily: 'var(--craft-font-display)' }}
                >
                  {activeMenu.name}
                </h2>
                <span
                  className="pt-1 text-2xl text-black"
                  style={{ fontFamily: 'var(--craft-font-display)' }}
                >
                  {formatRupiah(activeMenu.price)}
                </span>
              </div>
              {activeMenu.description && (
                <p className="mt-5 max-w-lg text-sm leading-7 text-[#444444]">{activeMenu.description}</p>
              )}
            </div>

            {variants.length > 0 && (
              <fieldset>
                <legend className="mb-3 text-xs font-bold uppercase tracking-[0.14em] text-black">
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
                        className={`flex min-h-12 items-center justify-between rounded-md border px-4 text-left text-sm transition-all duration-200 active:scale-[0.98] ${
                          isSelected
                            ? 'border-transparent !bg-black font-semibold !text-white'
                            : 'border-transparent !bg-[#f1e8da] !text-[#281a13] hover:!bg-[#e8dac4]'
                        }`}
                        aria-pressed={isSelected}
                      >
                        <span>{variant.name}</span>
                        {variant.extra_price > 0 && (
                          <span className={`text-xs ${isSelected ? 'text-[#c7a17a]' : 'text-[#54595f]'}`}>
                            +{formatRupiah(variant.extra_price)}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            )}

            <div>
              <span className="mb-3 block text-xs font-bold uppercase tracking-[0.14em] text-black">
                Jumlah
              </span>
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex min-h-12 items-center overflow-hidden rounded-md bg-[#f1e8da]">
                  <button
                    type="button"
                    onClick={() => setQuantity((value) => Math.max(1, value - 1))}
                    className="inline-flex min-h-11 min-w-11 items-center justify-center !px-0 !text-black transition-colors duration-200 hover:!bg-[#e8dac4]"
                    aria-label="Kurangi jumlah"
                  >
                    <Minus className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <span className="min-w-10 text-center text-sm font-bold" aria-live="polite">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((value) => Math.min(200, value + 1))}
                    className="inline-flex min-h-11 min-w-11 items-center justify-center !px-0 !text-black transition-colors duration-200 hover:!bg-[#e8dac4]"
                    aria-label="Tambah jumlah"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                {activeMenu.category === 'Signature Coffee' && (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setQuantity((value) => Math.min(200, value + 12))}
                      className="min-h-10 rounded-md border-0 !bg-[#f1e8da] !px-3 text-[0.68rem] font-bold uppercase tracking-[0.08em] !text-black transition hover:!bg-black hover:!text-white"
                    >
                      +1 Lusin (12)
                    </button>
                    <button
                      type="button"
                      onClick={() => setQuantity(36)}
                      className="min-h-10 rounded-md border-0 !bg-black !px-3 text-[0.68rem] font-bold uppercase tracking-[0.08em] !text-[#c7a17a] transition hover:!bg-[#1e1d19]"
                    >
                      Set 3 Lusin (36)
                    </button>
                  </div>
                )}
                <p className="text-sm text-[#444444]">
                  Total sementara <strong className="text-black">{formatRupiah(totalPrice)}</strong>
                </p>
              </div>
              {activeMenu.category === 'Signature Coffee' && (
                <p className="mt-2.5 text-xs leading-5 text-[#444444]">
                  Menu Signature Coffee mendukung <strong>Order Luar Kota</strong> (minimal gabungan 3 lusin / 36 item).
                </p>
              )}
            </div>
          </div>

          <div className="sticky bottom-0 z-10 flex items-center justify-between gap-3 border-t border-black/10 bg-[#f3ecde] px-5 py-3.5 md:static md:gap-4 md:p-7">
            <div>
              <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-[#444444]">
                Total pesanan
              </p>
              <p
                className="mt-1 whitespace-nowrap text-2xl leading-none md:text-3xl text-black"
                style={{ fontFamily: 'var(--craft-font-display)' }}
              >
                {formatRupiah(totalPrice)}
              </p>
            </div>
            <button
              type="button"
              onClick={handleAddToCart}
              className="inline-flex min-h-12 items-center justify-center gap-2.5 rounded-md border-0 !bg-black px-4 text-xs font-bold uppercase tracking-[0.08em] md:px-6 md:tracking-[0.16em] !text-white transition hover:!bg-[#1e1d19]"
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
