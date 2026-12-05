import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { useCart } from '../features/cart/CartContext.jsx';

const navLinks = [
  { name: 'Beranda', path: '/' },
  { name: 'Menu', path: '/menu' },
  { name: 'Event', path: '/events' },
  { name: 'Kunjungi', path: '/kunjungi' },
];

export default function Navbar() {
  const location = useLocation();
  const { totalQuantity, setIsOpen } = useCart();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  useEffect(() => {
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setIsMenuOpen(false);
    };

    document.addEventListener('keydown', closeOnEscape);
    document.body.classList.toggle('overlay-open', isMenuOpen);

    return () => {
      document.removeEventListener('keydown', closeOnEscape);
      document.body.classList.remove('overlay-open');
    };
  }, [isMenuOpen]);

  const isActive = (path) => location.pathname === path;
  const closeMenu = () => setIsMenuOpen(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#d3c3ad] bg-[#f3ece0]/95 backdrop-blur-sm">
      <div className="editorial-container flex min-h-[4.75rem] items-center justify-between gap-6">
        <Link to="/" className="group inline-flex min-h-11 items-center gap-3.5" onClick={closeMenu}>
          <span className="flex h-10 w-10 items-center justify-center bg-[#1a110c] p-1 transition group-hover:bg-[#b5451d]">
            <img
              src="/logo/himar-emblem.webp"
              alt="Logo Himar Coffee Garut"
              className="h-full w-full object-contain"
            />
          </span>
          <span className="leading-none">
            <span className="block font-serif text-xl font-medium tracking-[-0.04em] text-[#1a110c]">
              Himar Coffee
            </span>
            <span className="mt-1 block text-[0.6rem] font-bold uppercase tracking-[0.22em] text-[#38533b]">
              Garut · Est. Priangan
            </span>
          </span>
        </Link>

        <nav id="public-navigation" className="hidden items-center gap-9 lg:flex" aria-label="Navigasi utama">
          {navLinks.map((link) => (
            <Link
              key={link.path}
              to={link.path}
              onClick={closeMenu}
              className={`relative inline-flex min-h-11 items-center text-[0.7rem] font-bold uppercase tracking-[0.16em] transition ${
                isActive(link.path) ? 'text-[#b5451d]' : 'text-[#594d44] hover:text-[#1a110c]'
              }`}
            >
              {link.name}
              {isActive(link.path) && (
                <span className="absolute bottom-1.5 left-0 h-[2px] w-full bg-[#b5451d]" aria-hidden="true" />
              )}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="relative inline-flex min-h-11 items-center gap-2.5 border border-[#1a110c] bg-[#fbf7f0] px-4 text-[0.7rem] font-bold uppercase tracking-[0.14em] text-[#1a110c] transition hover:bg-[#1a110c] hover:text-[#fbf7f0]"
            aria-label="Buka keranjang pesanan"
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Pesanan</span>
            {totalQuantity > 0 && (
              <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center bg-[#b5451d] px-1 text-[0.62rem] font-bold text-[#fbf7f0]">
                {totalQuantity > 99 ? '99+' : totalQuantity}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setIsMenuOpen((open) => !open)}
            className="inline-flex min-h-11 min-w-11 items-center justify-center border border-[#1a110c]/25 text-[#1a110c] lg:hidden"
            aria-label={isMenuOpen ? 'Tutup menu' : 'Buka menu'}
            aria-expanded={isMenuOpen}
            aria-controls="mobile-navigation"
          >
            {isMenuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {isMenuOpen && (
        <div id="mobile-navigation" className="border-t border-[#d3c3ad] bg-[#1a110c] text-[#fbf7f0] lg:hidden">
          <nav className="editorial-container grid divide-y divide-[#f3ece0]/15 py-2" aria-label="Navigasi mobile">
            {navLinks.map((link, idx) => (
              <Link
                key={link.path}
                to={link.path}
                onClick={closeMenu}
                className={`flex min-h-14 items-center justify-between font-serif text-2xl transition ${
                  isActive(link.path) ? 'italic text-[#e08b65]' : 'text-[#fbf7f0] hover:text-[#e08b65]'
                }`}
              >
                <span>{link.name}</span>
                <span className="font-sans text-[0.62rem] font-bold uppercase tracking-[0.2em] text-[#f3ece0]/45">
                  0{idx + 1}
                </span>
              </Link>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}
