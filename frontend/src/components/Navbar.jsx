import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { useCart } from '../features/cart/CartContext.jsx';

export const PUBLIC_NAV_LINKS = [
  { name: 'Beranda', path: '/' },
  { name: 'Menu', path: '/menu' },
  { name: 'Event', path: '/events' },
  { name: 'Kunjungi', path: '/kunjungi' },
];

export function CraftMobileMenu({ isOpen, onClose }) {
  const location = useLocation();
  const isActive = (path) => location.pathname === path;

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
        <button
          type="button"
          id="mobile-menu-close"
          className="craft-mobile-close-btn"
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
                {PUBLIC_NAV_LINKS.map((link) => {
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
                        <span>{link.name}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </div>
        </div>
      </div>
    </>
  );
}

function HeaderBarContent({ locationPathname, totalQuantity, onOpenCart, isMenuOpen, onToggleMenu, navListId }) {
  const isActive = (path) => locationPathname === path;

  return (
    <div className="craft-header-inner">
      {/* Left: Navigation links (Beranda, Menu, Event, Kunjungi) */}
      <div className="craft-nav-left">
        <div
          className="elementor-element elementor-widget elementor-widget-craftcoffee-navigation-menu"
          data-element_type="widget"
          data-widget_type="craftcoffee-navigation-menu.default"
        >
          <div className="elementor-widget-container">
            <div className="themegoods-navigation-wrapper menu_style1">
              <nav className="menu-main-menu-container" aria-label="Navigasi utama">
                <ul id={navListId} className="nav">
                  {PUBLIC_NAV_LINKS.map((link) => {
                    const active = isActive(link.path);
                    return (
                      <li
                        key={link.path}
                        className={`menu-item ${active ? 'current-menu-item current_page_item' : ''}`}
                      >
                        <Link to={link.path} aria-current={active ? 'page' : undefined}>
                          {link.name}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </nav>
            </div>
          </div>
        </div>
      </div>

      {/* Center: Himar Coffee Logo */}
      <div className="craft-logo-center">
        <Link to="/" className="craft-logo-link">
          <img
            src="/logo/himar-logo.webp"
            alt="Logo Himar Coffee Garut"
            className="craft-logo-img"
            width="130"
            height="130"
          />
        </Link>
      </div>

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
