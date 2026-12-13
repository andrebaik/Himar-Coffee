import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu as MenuIcon, MessageCircle, X } from 'lucide-react';
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll } from 'motion/react';
import useBagWiggle from '../lib/useBagWiggle.js';
import useBasketOpen from '../lib/useBasketOpen.js';
import BasketIcon from './fx/BasketIcon.jsx';
import { useCart } from '../features/cart/CartContext.jsx';
import HimarWordmark from './fx/HimarWordmark.jsx';
import HimarEmblem from './fx/HimarEmblem.jsx';
import HoursList from './HoursList.jsx';
import { STORE, WHATSAPP_URL } from '../lib/store.js';

const navLinks = [
  { name: 'Beranda', path: '/beranda' },
  { name: 'Menu', path: '/menu' },
  { name: 'Event', path: '/events' },
  { name: 'Kunjungi', path: '/kunjungi' },
];

const EASE = [0.16, 1, 0.3, 1];

// Penanda halaman aktif: satu berlian (dari logo Himar) yang meluncur ke tautan aktif.
// Satu elemen tetap, posisinya diukur dari tautan aktif, agar tidak berkedip atau meleset
// saat lebar navbar sedang beranimasi.
function useActiveIndicator(navRef, pathname) {
  const [pos, setPos] = useState(null);
  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav) return undefined;
    const measure = () => {
      const active = nav.querySelector('a[aria-current="page"]');
      if (!active) return setPos(null);
      setPos(active.offsetLeft + active.offsetWidth / 2);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(nav);
    nav.querySelectorAll('a').forEach((a) => ro.observe(a));
    return () => ro.disconnect();
  }, [navRef, pathname]);
  return pos;
}

export default function Navbar() {
  const { totalQuantity } = useCart();
  const bagWiggle = useBagWiggle(totalQuantity);
  const { lidOpen, openCart } = useBasketOpen();
  const { pathname } = useLocation();
  const reduceMotion = useReducedMotion();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isHidden, setIsHidden] = useState(false);
  const { scrollY } = useScroll();
  const navRef = useRef(null);
  const indicatorX = useActiveIndicator(navRef, pathname);

  // Bar menyusut jadi kapsul setelah scroll; sembunyi saat turun, muncul saat naik.
  useMotionValueEvent(scrollY, 'change', (y) => {
    const prev = scrollY.getPrevious() ?? 0;
    setIsScrolled(y > 24);
    if (Math.abs(y - prev) < 4) return;
    setIsHidden(y > prev && y > 320);
  });

  useEffect(() => setIsMenuOpen(false), [pathname]);

  // Elemen sticky lain (mis. filter kategori Menu) membaca --nav-offset agar ikut naik saat navbar sembunyi.
  const navHidden = isHidden && !isMenuOpen;
  useEffect(() => {
    document.documentElement.toggleAttribute('data-nav-hidden', navHidden);
    return () => document.documentElement.removeAttribute('data-nav-hidden');
  }, [navHidden]);

  useEffect(() => {
    if (!isMenuOpen) return undefined;
    const onKey = (e) => e.key === 'Escape' && setIsMenuOpen(false);
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [isMenuOpen]);

  const close = () => setIsMenuOpen(false);
  const compact = isScrolled && !isMenuOpen;

  return (
    <motion.header
      className="sticky top-0 z-40 h-16 lg:h-[4.5rem]"
      animate={{ y: navHidden ? '-115%' : '0%' }}
      transition={{ duration: reduceMotion ? 0 : 0.45, ease: EASE }}
    >
      <div
        style={{
          width: compact
            ? 'min(100% - (var(--page-gutter) * 2), 58rem)'
            : 'min(100% - (var(--page-gutter) * 2), var(--content-width))',
        }}
        className={`mx-auto flex items-center justify-between gap-6 transition-[width,margin,padding,background-color,border-color,border-radius] duration-500 ease-[var(--ease-out-quart)] ${
          compact
            ? 'mt-2 h-[3.5rem] rounded-full border border-line-strong bg-roast/80 pl-3 pr-2 backdrop-blur-md lg:h-[3.75rem]'
            : 'mt-0 h-full rounded-none border border-transparent bg-transparent px-0'
        }`}
      >
        <Link to="/" onClick={close} className="group inline-flex min-h-11 items-center gap-3 text-sand" aria-label="Himar Coffee, ke halaman awal">
          <HimarEmblem className="h-9 w-auto transition-transform duration-500 ease-[var(--ease-out-quart)] group-hover:rotate-[-8deg]" title="" />
          <HimarWordmark className="h-[1.1rem] w-auto" title="" />
        </Link>

        <nav ref={navRef} className="relative hidden items-center gap-2 lg:flex" aria-label="Navigasi utama">
          {navLinks.map((link) => (
            <NavLink
              key={link.path}
              to={link.path}
              className={({ isActive }) =>
                `relative inline-flex min-h-11 items-center px-3 text-[0.95rem] font-medium transition-colors duration-300 ${
                  isActive ? 'text-sand' : 'text-foam/65 hover:text-sand'
                }`
              }
            >
              {link.name}
            </NavLink>
          ))}
          {indicatorX !== null && (
            <motion.span
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-0.5 left-0 h-1.5 w-1.5 bg-facet"
              initial={false}
              animate={{ x: indicatorX - 3, rotate: 45 }}
              transition={reduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 380, damping: 30 }}
            />
          )}
        </nav>

        <div className="flex items-center gap-2">
          {/* Tombol keranjang berupa keranjang piknik: tutupnya terangkat saat diklik, lalu panel terbuka */}
          <button
            type="button"
            onClick={openCart}
            className="group relative hidden h-14 w-16 items-end justify-center rounded-2xl transition-transform duration-300 active:scale-95 lg:inline-flex"
            aria-label={`Buka keranjang, ${totalQuantity} item`}
            aria-expanded={lidOpen}
          >
            <span key={bagWiggle.key} className={`block ${bagWiggle.className}`}>
              <BasketIcon open={lidOpen} className="h-12 w-auto transition-transform duration-300 group-hover:-translate-y-0.5" />
            </span>
            {totalQuantity > 0 && (
              <span
                key={totalQuantity}
                aria-hidden="true"
                className="animate-badge-pop absolute right-0 top-1 inline-flex h-6 min-w-6 items-center justify-center rounded-full border-2 border-roast bg-sand px-1.5 text-xs font-bold tabular-nums text-roast"
              >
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

      {/* HP: panel layar penuh */}
      <AnimatePresence>
        {isMenuOpen && (
          <motion.nav
            id="mobile-navigation"
            aria-label="Navigasi mobile"
            initial={reduceMotion ? { opacity: 0 } : { clipPath: 'inset(0 0 100% 0)' }}
            animate={reduceMotion ? { opacity: 1 } : { clipPath: 'inset(0 0 0% 0)' }}
            exit={reduceMotion ? { opacity: 0 } : { clipPath: 'inset(0 0 100% 0)' }}
            transition={{ duration: 0.5, ease: EASE }}
            className="fixed inset-x-0 bottom-0 top-16 flex flex-col overflow-y-auto bg-roast lg:hidden"
          >
            <ul className="wrap pt-6">
              {navLinks.map((link, i) => (
                <motion.li
                  key={link.path}
                  initial={reduceMotion ? false : { opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.12 + i * 0.06, ease: EASE }}
                >
                  <NavLink
                    to={link.path}
                    end
                    onClick={close}
                    className={({ isActive }) =>
                      `headline flex min-h-[4.5rem] items-center justify-between border-b border-line text-[2.5rem] leading-none ${
                        isActive ? 'text-sand' : 'text-foam/55'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {link.name}
                        {isActive && <span aria-hidden="true" className="h-2.5 w-2.5 rotate-45 bg-facet" />}
                      </>
                    )}
                  </NavLink>
                </motion.li>
              ))}
            </ul>

            <motion.div
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.4 }}
              className="wrap mt-auto grid gap-5 pb-28 pt-10 text-foam/75"
            >
              <div>
                <p className="text-sm text-husk">Alamat</p>
                <p className="mt-1">{STORE.street}, {STORE.shortArea}</p>
              </div>
              <div>
                <p className="text-sm text-husk">Jam buka</p>
                <HoursList className="mt-1" timeClassName="text-sand" />
              </div>
              <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="btn-ghost w-fit">
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                Hubungi lewat WhatsApp
              </a>
            </motion.div>
          </motion.nav>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
