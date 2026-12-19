import React, { useEffect, useState } from 'react';
import { ShoppingBasket } from 'lucide-react';
import ImageWithFallback from '../../components/ImageWithFallback.jsx';
import QuantityStepper from '../../components/QuantityStepper.jsx';
import Sheet from '../../components/Sheet.jsx';
import HimarEmblem from '../../components/fx/HimarEmblem.jsx';
import { formatRupiah } from '../../lib/format.js';
import { getMenuImage } from '../../lib/media.js';
import { useCart } from '../cart/CartContext.jsx';

const MAX_QTY = 200;

export default function MenuDetailModal({ menu, onClose }) {
  const { addToCart } = useCart();
  // Simpan menu terakhir supaya isi sheet tidak kosong saat animasi menutup.
  const [cachedMenu, setCachedMenu] = useState(menu);
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (menu) {
      setCachedMenu(menu);
      const list = Array.isArray(menu.variants) ? menu.variants : [];
      setSelectedVariant(list.length > 0 ? list[0] : null);
      setQuantity(1);
    }
  }, [menu]);

  const activeMenu = menu || cachedMenu;
  if (!activeMenu) return null;

  const variants = Array.isArray(activeMenu.variants) ? activeMenu.variants : [];
  const isSignature = activeMenu.category === 'Signature Coffee';
  const unitPrice = activeMenu.price + (selectedVariant?.extra_price || 0);
  const totalPrice = unitPrice * quantity;
  const image = getMenuImage(activeMenu);

  const handleAdd = () => {
    addToCart(activeMenu, selectedVariant, quantity);
    onClose();
  };

  return (
    <Sheet
      open={Boolean(menu)}
      onOpenChange={(open) => !open && onClose()}
      title={activeMenu.name}
      hideTitle
      desktopWidth="30rem"
      footer={
        <button type="button" onClick={handleAdd} className="btn-sand min-h-14 w-full justify-between px-6 text-base">
          <span className="inline-flex items-center gap-2">
            <ShoppingBasket className="h-5 w-5" aria-hidden="true" />
            Tambah ke keranjang
          </span>
          <span className="tabular-nums">{formatRupiah(totalPrice)}</span>
        </button>
      }
    >
      <div className="px-5 pb-6 lg:px-7">
        <div className="overflow-hidden rounded-[var(--radius-card)]">
          {image ? (
            <ImageWithFallback
              tone="night"
              src={image}
              alt={`Foto ${activeMenu.name}`}
              aspectRatio="aspect-[4/3] lg:aspect-square"
              fallbackLabel={activeMenu.name}
            />
          ) : (
            <div className="relative aspect-[4/3] overflow-hidden bg-roast lg:aspect-square" aria-hidden="true">
              <HimarEmblem title="" className="absolute left-1/2 top-[10%] w-[90%] -translate-x-1/2 text-sand/10" />
            </div>
          )}
        </div>

        <div className="mt-6 flex items-start justify-between gap-4">
          <div>
            <p className="text-sm text-husk">{activeMenu.category}</p>
            <h2 className="headline mt-1 text-[2rem]">{activeMenu.name}</h2>
          </div>
          <p className="shrink-0 pt-6 text-lg tabular-nums text-sand">{formatRupiah(activeMenu.price)}</p>
        </div>
        {activeMenu.description && <p className="mt-3 leading-7 text-foam/75">{activeMenu.description}</p>}

        {variants.length > 0 && (
          <fieldset className="mt-8">
            <legend className="mb-3 font-semibold text-foam">Varian</legend>
            <div className="grid grid-cols-2 gap-2">
              {variants.map((variant) => {
                const active = selectedVariant?.name === variant.name;
                return (
                  <button
                    key={variant.name}
                    type="button"
                    onClick={() => setSelectedVariant(variant)}
                    aria-pressed={active}
                    className={`flex min-h-12 items-center justify-between rounded-2xl border px-4 text-left transition-colors duration-200 ${
                      active ? 'border-sand bg-sand text-roast' : 'border-line-strong text-foam hover:border-sand/60'
                    }`}
                  >
                    <span className="font-medium">{variant.name}</span>
                    {variant.extra_price > 0 && (
                      <span className={`text-sm ${active ? 'text-roast/70' : 'text-husk'}`}>+{formatRupiah(variant.extra_price)}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </fieldset>
        )}

        <div className="mt-8">
          <p className="mb-3 font-semibold text-foam">Jumlah</p>
          <div className="flex flex-wrap items-center gap-3">
            <QuantityStepper
              value={quantity}
              onDecrement={() => setQuantity((v) => Math.max(1, v - 1))}
              onIncrement={() => setQuantity((v) => Math.min(MAX_QTY, v + 1))}
              max={MAX_QTY}
            />
            {isSignature && (
              <>
                <button
                  type="button"
                  onClick={() => setQuantity((v) => Math.min(MAX_QTY, v + 12))}
                  className="min-h-11 rounded-full border border-line-strong px-4 text-sm text-sand hover:border-sand"
                >
                  +1 lusin
                </button>
                <button
                  type="button"
                  onClick={() => setQuantity(36)}
                  className="min-h-11 rounded-full border border-facet/40 px-4 text-sm text-facet hover:border-facet"
                >
                  Jadikan 3 lusin
                </button>
              </>
            )}
          </div>
          {isSignature && (
            <p className="mt-3 text-sm leading-6 text-husk">
              Signature Coffee bisa dipesan untuk luar kota, minimal 3 lusin (36 item) gabungan semua rasa.
            </p>
          )}
        </div>
      </div>
    </Sheet>
  );
}
