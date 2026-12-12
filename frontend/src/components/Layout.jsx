import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import Navbar, { CraftMobileMenu } from './Navbar.jsx';
import Footer from './Footer.jsx';
import CartDrawer from '../features/cart/CartDrawer.jsx';
import ChatWidget from '../features/chat/ChatWidget.jsx';
import { useCraftPlugins } from '../craft/useCraftPlugins.js';

// Routes whose topmost section is a full-bleed dark hero beneath the transparent Craft header
const TRANSPARENT_HERO_ROUTES = new Set(['/', '/menu', '/events', '/tentang-kami', '/kunjungi']);

function ScrollToHash() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const id = decodeURIComponent(hash.slice(1));
      const frame = requestAnimationFrame(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });

      return () => cancelAnimationFrame(frame);
    }

    window.scrollTo(0, 0);
    return undefined;
  }, [pathname, hash]);

  return null;
}

export default function Layout({ children }) {
  const { pathname } = useLocation();
  const perspectiveRef = useRef(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const modalTimeoutRef = useRef(0);

  const hasTransparentHero = TRANSPARENT_HERO_ROUTES.has(pathname) || pathname.startsWith('/events/');

  // Initialize and clean up Craft jQuery / Elementor plugins across SPA route transitions
  useCraftPlugins(pathname, { scopeRef: perspectiveRef });

  const closeMobileMenu = useCallback(() => {
    setIsMobileMenuOpen(false);
    document.body.classList.remove('js-nav');
    if (modalTimeoutRef.current) {
      window.clearTimeout(modalTimeoutRef.current);
    }
    modalTimeoutRef.current = window.setTimeout(() => {
      document.body.classList.remove('modalview');
      document.body.style.overflow = '';
    }, 400);
  }, []);

  const openMobileMenu = useCallback(() => {
    if (modalTimeoutRef.current) {
      window.clearTimeout(modalTimeoutRef.current);
    }
    setIsMobileMenuOpen(true);
    document.body.classList.add('modalview', 'js-nav');
  }, []);

  const toggleMobileMenu = useCallback(() => {
    if (isMobileMenuOpen) {
      closeMobileMenu();
    } else {
      openMobileMenu();
    }
  }, [isMobileMenuOpen, closeMobileMenu, openMobileMenu]);

  // Close mobile menu automatically on route change
  useEffect(() => {
    setIsMobileMenuOpen(false);
    document.body.classList.remove('js-nav', 'modalview');
    document.body.style.overflow = '';
  }, [pathname]);

  // Close mobile menu on Escape key (PRD Section 9 accessibility)
  useEffect(() => {
    if (!isMobileMenuOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        closeMobileMenu();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMobileMenuOpen, closeMobileMenu]);

  useEffect(() => {
    return () => {
      if (modalTimeoutRef.current) {
        window.clearTimeout(modalTimeoutRef.current);
      }
      document.body.classList.remove('js-nav', 'modalview');
      document.body.style.overflow = '';
    };
  }, []);

  const handleGoToTop = (event) => {
    event.preventDefault();
    const reduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
  };

  return (
    <div className="craft-scope">
      <ScrollToHash />

      <div id="perspective" ref={perspectiveRef}>
        <CraftMobileMenu isOpen={isMobileMenuOpen} onClose={closeMobileMenu} />

        <div
          id="wrapper"
          className={hasTransparentHero ? 'hasbg transparent' : ''}
        >
          <Navbar
            transparentOnTop={hasTransparentHero}
            isMobileMenuOpen={isMobileMenuOpen}
            onToggleMobileMenu={toggleMobileMenu}
          />

          <div id="page-content-wrapper" className="no-title wide">
            <main key={pathname}>{children}</main>
          </div>
        </div>

        <Footer />

        <a id="go-to-top" href="#top" onClick={handleGoToTop} aria-label="Kembali ke atas">
          <span className="ti-arrow-up" aria-hidden="true" />
        </a>
      </div>

      <div className="craft-ui-layer">
        <CartDrawer />
        <ChatWidget />
      </div>
    </div>
  );
}
