import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowUpRight, Coffee, Menu, ShoppingBag, X } from 'lucide-react';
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
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 8);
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
    <>
      <header className="sticky top-0 z-40">
        <div className="site-container pt-3 pb-2 sm:pt-4">
          <div
            className={`flex items-center justify-between gap-4 rounded-full border px-3 py-2 transition-all duration-300 sm:px-4 ${
              isScrolled
                ? 'border-line/90 bg-surface/85 shadow-soft backdrop-blur-xl'
                : 'border-transparent bg-cream/55 backdrop-blur-md'
            }`}
          >
            <Link to="/" className="group flex items-center gap-3 pl-1" onClick={closeMenu}>
              <span data-navbar-logo className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-espresso p-1 shadow-soft transition group-hover:bg-terracotta sm:h-14 sm:w-14">
                <img src="/logo-himar-mark.png" alt="" className="h-full w-full object-contain" />
                <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border-2 border-cream bg-terracotta transition group-hover:bg-espresso" />
              </span>
              <span className="leading-none">
                <img
                  src="/logo-himar-wordmark.png"
                  alt="Himar Coffee"
                  className="h-auto w-28 object-contain sm:w-36"
                />
                <span className="mt-1 block text-[0.58rem] font-semibold uppercase tracking-[0.22em] text-sage">
                  Tarogong Kidul · Garut
                </span>
              </span>
            </Link>

            <nav className="hidden items-center gap-1 lg:flex" aria-label="Navigasi utama">
              {navLinks.map((link) => (
                <Link
                  key={link.path}
                  to={link.path}
                  onClick={closeMenu}
                  className={`rounded-full px-4 py-2.5 text-[0.82rem] font-medium transition ${
                    isActive(link.path)
                      ? 'bg-cream-deep text-espresso'
                      : 'text-muted hover:bg-cream-deep/60 hover:text-espresso'
                  }`}
                >
                  {link.name}
                </Link>
              ))}
            </nav>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsOpen(true)}
                className="group relative inline-flex min-h-11 items-center gap-2 rounded-full bg-espresso py-2 pl-4 pr-3 text-[0.8rem] font-semibold text-cream transition hover:bg-terracotta"
                aria-label="Buka keranjang pesanan"
              >
                <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">Keranjang</span>
                {totalQuantity > 0 && (
                  <span className="ml-1 flex h-6 min-w-6 items-center justify-center rounded-full bg-terracotta px-1.5 text-[0.65rem] font-bold text-white transition group-hover:bg-espresso">
                    {totalQuantity > 99 ? '99+' : totalQuantity}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setIsMenuOpen(true)}
                className="icon-btn lg:hidden"
                aria-label="Buka menu"
                aria-expanded={isMenuOpen}
                aria-controls="mobile-navigation"
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {isMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" id="mobile-navigation">
          <button
            type="button"
            className="absolute inset-0 bg-espresso/45 backdrop-blur-sm"
            onClick={closeMenu}
            aria-label="Tutup menu"
          />
          <div className="absolute inset-x-3 top-3 overflow-hidden rounded-[2rem] border border-line bg-surface p-5 shadow-lift fade-up">
            <div className="flex items-center justify-between">
              <Link to="/" className="flex items-center gap-3" onClick={closeMenu}>
                <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-espresso p-1">
                  <img src="/logo-himar-mark.png" alt="" className="h-full w-full object-contain" />
                </span>
                <img src="/logo-himar-wordmark.png" alt="Himar Coffee" className="h-auto w-32 object-contain" />
              </Link>
              <button type="button" onClick={closeMenu} className="icon-btn" aria-label="Tutup menu">
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <nav className="mt-6 grid gap-1.5" aria-label="Navigasi mobile">
              {navLinks.map((link, index) => (
                <Link
                  key={link.path}
                  to={link.path}
                  onClick={closeMenu}
                  className={`group flex items-center justify-between rounded-2xl px-4 py-4 transition ${
                    isActive(link.path)
                      ? 'bg-cream-deep text-espresso'
                      : 'text-espresso-soft hover:bg-cream-deep/70 hover:text-espresso'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <span className="text-[0.65rem] font-semibold tabular-nums text-muted">
                      0{index + 1}
                    </span>
                    <span className="font-display text-2xl">{link.name}</span>
                  </span>
                  <ArrowUpRight className="h-5 w-5 text-muted transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-terracotta" aria-hidden="true" />
                </Link>
              ))}
            </nav>

            <div className="mt-5 rounded-2xl bg-cream-deep/70 p-4">
              <p className="flex items-center gap-2 text-xs font-semibold text-espresso">
                <Coffee className="h-4 w-4 text-terracotta" aria-hidden="true" />
                Buka setiap hari, 10.00–22.00 WIB
              </p>
              <p className="mt-1.5 text-xs leading-5 text-muted">
                Jl. Patriot No. 12, Tarogong Kidul, Garut.
              </p>
              <Link
                to="/menu"
                onClick={closeMenu}
                className="btn btn-primary btn-sm mt-3 w-full"
              >
                Lihat menu
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
