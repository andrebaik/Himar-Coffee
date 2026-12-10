import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { useCart } from '../features/cart/CartContext.jsx';
import { usePresence } from './Motion.jsx';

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
  const [isScrolled, setIsScrolled] = useState(false);
  const { shouldRender: shouldRenderMenu, isEntered: isMenuEntered } = usePresence(isMenuOpen, 320);

  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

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
    <header
      className={`sticky top-0 z-40 border-b transition-all duration-500 ease-[var(--ease-out-expo)] ${
        isScrolled
          ? 'border-[#d3c3ad] bg-[#fbf7f0]/90 shadow-[0_12px_34px_rgba(26,17,12,0.08)] backdrop-blur-md'
          : 'border-[#d3c3ad] bg-[#f3ece0]/95 backdrop-blur-sm'
      }`}
    >
      <div
        className={`editorial-container flex items-center justify-between gap-6 transition-all duration-500 ease-[var(--ease-out-expo)] ${
          isScrolled ? 'min-h-[4.15rem]' : 'min-h-[4.75rem]'
        }`}
      >
        <Link to="/" className="group inline-flex min-h-11 items-center gap-3.5" onClick={closeMenu}>
          <span className="flex h-10 w-10 items-center justify-center bg-[#1a110c] p-1 transition-all duration-300 ease-[var(--ease-out-quart)] group-hover:scale-105 group-hover:bg-[#b5451d]">
            <img
              src="/logo/himar-emblem.webp"
              alt="Logo Himar Coffee Garut"
              className="h-full w-full object-contain"
            />
          </span>
          <span className="leading-none">
            <span className="block font-serif text-xl font-medium tracking-[-0.04em] text-[#1a110c] transition-colors duration-300 group-hover:text-[#b5451d]">
              Himar Coffee
            </span>
            <span className="mt-1 block text-[0.6rem] font-bold uppercase tracking-[0.22em] text-[#38533b]">
              Garut · Est. Priangan
            </span>
          </span>
        </Link>

        <nav id="public-navigation" className="hidden items-center gap-9 lg:flex" aria-label="Navigasi utama">
          {navLinks.map((link) => {
            const active = isActive(link.path);
            return (
              <Link
                key={link.path}
                to={link.path}
                onClick={closeMenu}
                className={`relative inline-flex min-h-11 items-center text-[0.7rem] font-bold uppercase tracking-[0.16em] transition-colors duration-300 after:absolute after:bottom-1.5 after:left-0 after:h-[2px] after:w-full after:origin-left after:bg-[#b5451d] after:transition-transform after:duration-300 after:ease-[var(--ease-out-quart)] ${
                  active
                    ? 'text-[#b5451d] after:scale-x-100'
                    : 'text-[#594d44] hover:text-[#1a110c] after:scale-x-0 hover:after:scale-x-100'
                }`}
              >
                {link.name}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="relative inline-flex min-h-11 items-center gap-2.5 border border-[#1a110c] bg-[#fbf7f0] px-4 text-[0.7rem] font-bold uppercase tracking-[0.14em] text-[#1a110c] transition-all duration-300 ease-[var(--ease-out-quart)] hover:bg-[#1a110c] hover:text-[#fbf7f0] active:scale-[0.97]"
            aria-label="Buka keranjang pesanan"
          >
            <ShoppingBag className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5" aria-hidden="true" />
            <span className="hidden sm:inline">Pesanan</span>
            {totalQuantity > 0 && (
              <span
                key={totalQuantity}
                className="animate-badge-pop absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center bg-[#b5451d] px-1 text-[0.62rem] font-bold text-[#fbf7f0]"
              >
                {totalQuantity > 99 ? '99+' : totalQuantity}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setIsMenuOpen((open) => !open)}
            className="inline-flex min-h-11 min-w-11 items-center justify-center border border-[#1a110c]/25 text-[#1a110c] transition-colors duration-300 hover:border-[#1a110c] lg:hidden"
            aria-label={isMenuOpen ? 'Tutup menu' : 'Buka menu'}
            aria-expanded={isMenuOpen}
            aria-controls="mobile-navigation"
          >
            <span className="transition-transform duration-300 ease-[var(--ease-out-quart)]">
              {isMenuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
            </span>
          </button>
        </div>
      </div>

      {shouldRenderMenu && (
        <div
          id="mobile-navigation"
          className={`overflow-hidden border-t border-[#d3c3ad] bg-[#1a110c] text-[#fbf7f0] transition-all duration-300 ease-[var(--ease-out-expo)] lg:hidden ${
            isMenuEntered ? 'translate-y-0 opacity-100' : '-translate-y-3 opacity-0'
          }`}
        >
          <nav className="editorial-container grid divide-y divide-[#f3ece0]/15 py-2" aria-label="Navigasi mobile">
            {navLinks.map((link, idx) => (
              <Link
                key={link.path}
                to={link.path}
                onClick={closeMenu}
                style={{ transitionDelay: isMenuEntered ? `${idx * 45}ms` : '0ms' }}
                className={`flex min-h-14 items-center justify-between font-serif text-2xl transition-all duration-300 ${
                  isMenuEntered ? 'translate-x-0 opacity-100' : '-translate-x-3 opacity-0'
                } ${
                  isActive(link.path) ? 'italic text-[#e08b65]' : 'text-[#fbf7f0] hover:pl-2 hover:text-[#e08b65]'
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
