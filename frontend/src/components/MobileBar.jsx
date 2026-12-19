import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Coffee, MessageCircle } from 'lucide-react';
import useBagWiggle from '../lib/useBagWiggle.js';
import RattanBasket from './fx/RattanBasket.jsx';
import { useCart } from '../features/cart/CartContext.jsx';
import { formatRupiah } from '../lib/format.js';

/**
 * Bottom bar HP: menu, keranjang, dan tanya barista selalu satu ketukan.
 */
export default function MobileBar() {
  const { totalQuantity, estimatedTotal, setIsOpen } = useCart();
  const bagWiggle = useBagWiggle(totalQuantity);
  const { pathname } = useLocation();
  const openChat = () => document.getElementById('himar-chat-toggle')?.click();
  const hasItems = totalQuantity > 0;

  // Checkout punya bar bayar sendiri.
  if (pathname === '/checkout') return null;

  return (
    <nav
      aria-label="Aksi cepat"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-roast/95 backdrop-blur-lg lg:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="wrap flex h-[var(--mobile-bar-h)] items-center gap-2">
        <NavLink
          to="/menu"
          className={({ isActive }) =>
            `flex h-12 w-12 shrink-0 min-[360px]:w-14 flex-col items-center justify-center gap-0.5 rounded-2xl text-[0.7rem] font-medium ${isActive ? 'bg-crema text-sand' : 'text-foam/70'}`
          }
        >
          <Coffee className="h-5 w-5" aria-hidden="true" />
          Menu
        </NavLink>

        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className={`flex h-12 min-w-0 flex-1 items-center justify-between gap-3 whitespace-nowrap rounded-full pl-3 pr-5 font-semibold transition-colors duration-300 active:scale-[0.98] ${
            hasItems ? 'bg-sand text-roast' : 'bg-crema text-sand'
          }`}
          aria-label={hasItems ? `Buka keranjang, ${totalQuantity} item, total ${formatRupiah(estimatedTotal)}` : 'Buka keranjang'}
        >
          <span className="inline-flex items-center gap-2.5">
            {/* Keranjang rotan mini; jumlah item tampil di alasnya */}
            <span key={bagWiggle.key} className={`inline-flex shrink-0 ${bagWiggle.className}`}>
              <RattanBasket count={totalQuantity} size="sm" />
            </span>
            {!hasItems && <span>Keranjang</span>}
          </span>
          {hasItems && <span className="text-[0.95rem] tabular-nums">{formatRupiah(estimatedTotal)}</span>}
        </button>

        <button
          type="button"
          onClick={openChat}
          className="flex h-12 w-12 shrink-0 min-[360px]:w-14 flex-col items-center justify-center gap-0.5 rounded-2xl text-[0.7rem] font-medium text-foam/70"
        >
          <MessageCircle className="h-5 w-5" aria-hidden="true" />
          Tanya
        </button>
      </div>
    </nav>
  );
}
