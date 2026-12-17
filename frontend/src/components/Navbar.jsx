import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, MapPin, Menu, ShoppingBag, X } from 'lucide-react';
import { useCart } from '../features/cart/CartContext.jsx';
import SocialLinks from './SocialLinks.jsx';
import StoreStatus from './StoreStatus.jsx';
import { getStoreStatus } from '../lib/hours.js';
import { STORE_MAPS_URL } from '../lib/location.js';

export const PUBLIC_NAV_LINKS = [
  { name: 'Beranda', path: '/' },
  { name: 'Menu', path: '/menu' },
  { name: 'Event', path: '/events' },
  { name: 'Tentang Kami', path: '/tentang-kami' },
  { name: 'Kunjungi', path: '/kunjungi' },
];

// Sub-halaman (mis. /events/:id) ikut menandai menu induknya
const isActivePath = (pathname, path) =>
  pathname === path || (path !== '/' && pathname.startsWith(`${path}/`));

export function CraftMobileMenu({ isOpen, onClose }) {
  const location = useLocation();
  const isActive = (path) => isActivePath(location.pathname, path);
  // Status buka dihitung ulang tiap kali menu dibuka
  const status = isOpen ? getStoreStatus() : null;
  const tabIndex = isOpen ? 0 : -1;

  return (
    <>
      <a
        id="btn-close-mobile-menu"
        href="#close-menu"
        className={isOpen ? 'open' : ''}
        aria-label="Tutup menu"
        onClick={(event) => {
          event.preventDefault();
          onClose();
        }}
      />

      <div className="mobile-menu-wrapper" aria-hidden={!isOpen}>
        <Link to="/" onClick={onClose} className="craft-mobile-menu-brand" tabIndex={tabIndex}>
          <img src="/logo/himar-emblem.webp" alt="" width="40" height="40" />
          <span>Himar Coffee</span>
        </Link>

        <button
          type="button"
          id="mobile-menu-close"
          className="craft-mobile-close-btn craft-close-btn is-on-light"
          onClick={onClose}
          aria-label="Tutup menu"
          tabIndex={isOpen ? 0 : -1}
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        <div className="mobile-menu-content">
          <div className="menu-main-menu-container">
            <nav aria-label="Navigasi mobile">
              <ul id="mobile_main_menu" className="mobile-main-nav">
                {PUBLIC_NAV_LINKS.map((link, index) => {
                  const active = isActive(link.path);
                  return (
                    <li
                      key={link.path}
                      className={`menu-item ${active ? 'current-menu-item current_page_item' : ''}`}
                    >
                      <Link
                        to={link.path}
                        onClick={onClose}
                        aria-current={active ? 'page' : undefined}
                        tabIndex={isOpen ? 0 : -1}
                      >
                        <span className="craft-mobile-nav-label">
                          <span className="craft-mobile-nav-index" aria-hidden="true">
                            {String(index + 1).padStart(2, '0')}
                          </span>
                          <span>{link.name}</span>
                        </span>
                        <ArrowRight className="craft-mobile-nav-arrow" aria-hidden="true" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </div>

          <div className="craft-mobile-menu-info">
            {status && (
              <Link
                to="/kunjungi"
                onClick={onClose}
                tabIndex={tabIndex}
                className={`craft-mobile-menu-status ${status.isOpen ? 'is-open' : ''}`}
              >
                <span className="craft-mobile-menu-status-dot" aria-hidden="true" />
                {status.title} · {status.note.toLowerCase()}
              </Link>
            )}
            <a
              href={STORE_MAPS_URL}
              target="_blank"
              rel="noopener noreferrer"
              tabIndex={tabIndex}
              className="craft-mobile-menu-address"
            >
              <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Jl. Ahmad Yani No. 202, Garut Kota
            </a>
            <SocialLinks className="is-mobile-menu" tabIndex={tabIndex} />
          </div>
        </div>
      </div>
    </>
  );
}

function BrandLink() {
  return (
    <Link to="/" className="craft-brand-link" aria-label="Himar Coffee, ke beranda">
      <img src="/logo/himar-emblem.webp" alt="" className="craft-brand-emblem" width="60" height="60" />
      <span className="craft-brand-text">
        <span className="craft-brand-name">Himar Coffee</span>
      </span>
    </Link>
  );
}

/**
 * Header atas: merek | menu | medali logo | pesanan.
 * Header scroll (isSticky): merek | menu di tengah | pesanan.
 */
function HeaderBarContent({ isSticky = false, locationPathname, totalQuantity, onOpenCart, isMenuOpen, onToggleMenu, navListId }) {
  const isActive = (path) => isActivePath(locationPathname, path);

  const navigation = (
    <nav className="craft-nav-wrap" aria-label="Navigasi utama">
      <ul id={navListId} className="craft-nav-list">
        {PUBLIC_NAV_LINKS.map((link) => {
          const active = isActive(link.path);
          return (
            <li
              key={link.path}
              className={`craft-nav-item ${active ? 'is-active' : ''}`}
            >
              <Link
                to={link.path}
                className="craft-nav-link"
                aria-current={active ? 'page' : undefined}
              >
                {link.name}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );

  return (
    <div className="craft-header-inner">
      <div className="craft-brand-cell">
        <BrandLink />
      </div>

      {isSticky ? (
        <div className="craft-nav-center">{navigation}</div>
      ) : (
        <>
          <div className="craft-nav-left">{navigation}</div>
          <div className="craft-logo-center">
            <Link to="/" className="craft-logo-link">
              <img
                src="/logo/himar-emblem.webp"
                alt="Logo Himar Coffee Garut"
                className="craft-logo-img"
                width="130"
                height="130"
              />
            </Link>
          </div>
        </>
      )}

      <div className="craft-header-right">
        <SocialLinks className="is-header" />

        {!isSticky && <StoreStatus />}

        {/* Right: Pesanan Cart Drawer button + Mobile menu button */}
        <div className="craft-actions-right">
          <button
            type="button"
            onClick={onOpenCart}
            className="craft-order-btn"
            aria-label="Buka keranjang pesanan"
          >
            <ShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Pesanan</span>
            {totalQuantity > 0 && (
              <span key={totalQuantity} className="craft-order-badge animate-badge-pop">
                {totalQuantity > 99 ? '99+' : totalQuantity}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleMenu}
            className="craft-mobile-trigger"
            aria-label={isMenuOpen ? 'Tutup menu' : 'Buka menu'}
            aria-expanded={isMenuOpen}
            aria-controls="mobile_main_menu"
          >
            {isMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Navbar({
  transparentOnTop = false,
  isMobileMenuOpen = false,
  onToggleMobileMenu = () => {},
}) {
  const location = useLocation();
  const { totalQuantity, setIsOpen } = useCart();
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY >= 100);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [location.pathname]);

  const topHeaderToneClass = transparentOnTop ? 'is-transparent' : 'is-solid-top is-solid-cream';

  return (
    <>
      {/* Primary top header (#elementor-header) */}
      <header
        id="elementor-header"
        className={`main-menu-wrapper craft-header-bar ${topHeaderToneClass} ${
          isScrolled ? 'is-hidden-on-scroll' : 'visible'
        }`}
      >
        <HeaderBarContent
          locationPathname={location.pathname}
          totalQuantity={totalQuantity}
          onOpenCart={() => setIsOpen(true)}
          isMenuOpen={isMobileMenuOpen}
          onToggleMenu={onToggleMobileMenu}
          navListId="nav_menu_top"
        />
      </header>

      {/* Solid sticky header (#elementor-sticky-header) activated on scroll >= 100px */}
      <div
        id="elementor-sticky-header"
        className={`main-menu-wrapper craft-header-bar is-solid-cream ${isScrolled ? 'visible' : ''}`}
        aria-hidden={!isScrolled}
      >
        <HeaderBarContent
          isSticky
          locationPathname={location.pathname}
          totalQuantity={totalQuantity}
          onOpenCart={() => setIsOpen(true)}
          isMenuOpen={isMobileMenuOpen}
          onToggleMenu={onToggleMobileMenu}
          navListId="nav_menu_sticky"
        />
      </div>
    </>
  );
}
