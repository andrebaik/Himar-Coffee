import React, { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu as MenuIcon, ShoppingBag, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useCart } from '../features/cart/CartContext.jsx';
import HimarWordmark from './fx/HimarWordmark.jsx';
import HimarEmblem from './fx/HimarEmblem.jsx';
import OpenStatus from './OpenStatus.jsx';

const navLinks = [
  { name: 'Menu', path: '/menu' },
  { name: 'Event', path: '/events' },
  { name: 'Kunjungi', path: '/kunjungi' },
];

export default function Navbar() {
  const { totalQuantity, setIsOpen } = useCart();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && setIsMenuOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const close = () => setIsMenuOpen(false);

  return (
    <header
      className={`sticky top-0 z-40 transition-[background-color,border-color] duration-500 ${
        isScrolled || isMenuOpen
          ? 'border-b border-line bg-roast/90 backdrop-blur-lg'
          : 'border-b border-transparent bg-roast'
      }`}
    >
      <div className="wrap flex min-h-16 items-center justify-between gap-6 lg:min-h-[4.5rem]">
        <Link to="/" onClick={close} className="group inline-flex min-h-11 items-center gap-3 text-sand" aria-label="Himar Coffee, ke beranda">
          <HimarEmblem className="h-9 w-auto transition-transform duration-500 ease-[var(--ease-out-quart)] group-hover:rotate-[-6deg]" title="" />
          <HimarWordmark className="h-[1.15rem] w-auto" title="" />
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Navigasi utama">
          {navLinks.map((link) => (
            <NavLink
              key={link.path}
              to={link.path}
              className={({ isActive }) =>
                `relative inline-flex min-h-11 items-center rounded-full px-4 text-[0.95rem] font-medium transition-colors duration-300 ${
                  isActive ? 'bg-crema text-sand' : 'text-foam/75 hover:text-sand'
                }`
              }
            >
              {link.name}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <OpenStatus compact className="inline-flex lg:hidden" />
          <OpenStatus className="hidden lg:inline-flex" />

          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="relative hidden min-h-11 items-center gap-2 rounded-full bg-sand px-5 font-semibold text-roast transition-colors duration-300 hover:bg-foam active:scale-[0.97] lg:inline-flex"
            aria-label={`Buka keranjang, ${totalQuantity} item`}
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            Keranjang
            {totalQuantity > 0 && (
              <span key={totalQuantity} className="animate-badge-pop ml-0.5 inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-roast px-1.5 text-xs text-sand">
                {totalQuantity > 99 ? '99+' : totalQuantity}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setIsMenuOpen((o) => !o)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line-strong text-sand lg:hidden"
            aria-label={isMenuOpen ? 'Tutup navigasi' : 'Buka navigasi'}
            aria-expanded={isMenuOpen}
            aria-controls="mobile-navigation"
          >
            {isMenuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <MenuIcon className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {isMenuOpen && (
          <motion.nav
            id="mobile-navigation"
            aria-label="Navigasi mobile"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden lg:hidden"
          >
            <div className="wrap grid pb-6 pt-2">
              {[{ name: 'Beranda', path: '/' }, ...navLinks].map((link) => (
                <NavLink
                  key={link.path}
                  to={link.path}
                  end
                  onClick={close}
                  className={({ isActive }) =>
                    `headline flex min-h-14 items-center border-b border-line text-3xl ${isActive ? 'text-sand' : 'text-foam/60'}`
                  }
                >
                  {link.name}
                </NavLink>
              ))}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
