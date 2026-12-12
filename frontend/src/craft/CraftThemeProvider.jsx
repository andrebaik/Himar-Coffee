import React, { useEffect, useLayoutEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { cleanupCraftScope } from './useCraftPlugins.js';
import { loadCraftScripts } from './loader.js';

const CRAFT_THEME_LINK_ID = 'craft-theme-css';
const CRAFT_FONTS_LINK_ID = 'craft-google-fonts';
const LOFTLOADER_SESSION_KEY = 'himar_craft_loftloader_shown';
const LOADER_MAX_WAIT = 6000;

// Required body classes from PRD Section 3.2
const PUBLIC_BODY_CLASSES = [
  'theme-craftcoffee',
  'menu-transparent',
  'lightbox-black',
  'leftalign',
  'elementor-default',
  'elementor-kit-6338',
  'elementor-page',
];

// Any transient body classes that Craft plugins may toggle during public browsing
const TRANSIENT_CRAFT_BODY_CLASSES = [
  'home',
  'loftloader-lite-enabled',
  'loaded',
  'js-nav',
  'modalview',
  'hover',
  'has-smoove',
  'smoove-overflow',
  'overflow_hidden',
  'elementor-fullscreen',
  'gallery-horizontal',
];

let loftloaderShownInMemory = false;

function hasShownLoftloaderBefore() {
  if (loftloaderShownInMemory) return true;
  try {
    return window.sessionStorage.getItem(LOFTLOADER_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

function markLoftloaderShown() {
  loftloaderShownInMemory = true;
  try {
    window.sessionStorage.setItem(LOFTLOADER_SESSION_KEY, '1');
  } catch {
    // Ignore storage quota / private mode errors
  }
}

function isReducedMotionPreferred() {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function ensureHeadStylesheet(id, href) {
  let link = document.getElementById(id);
  if (!link) {
    link = document.createElement('link');
    link.id = id;
    link.rel = 'stylesheet';
    link.type = 'text/css';
    link.media = 'all';
    link.href = href;
    document.head.appendChild(link);
  }
  return link;
}

function removeHeadStylesheet(id) {
  const link = document.getElementById(id);
  if (link) {
    link.remove();
  }
}

export default function CraftThemeProvider({ children }) {
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin');
  const isHomeRoute = location.pathname === '/';

  const [showLoader, setShowLoader] = useState(() => {
    if (typeof window === 'undefined') return false;
    // Hanya di beranda, agar tab baru (mis. detail event) tidak ikut menunggu
    if (window.location.pathname !== '/') return false;
    if (isReducedMotionPreferred()) return false;
    return !hasShownLoftloaderBefore();
  });
  const [isLogoReady, setIsLogoReady] = useState(false);
  const [dismissLoader, setDismissLoader] = useState(false);

  // Inject/remove Craft stylesheets and body/html classes synchronously before paint (PRD 7.2)
  useLayoutEffect(() => {
    if (isAdminRoute) {
      removeHeadStylesheet(CRAFT_THEME_LINK_ID);
      removeHeadStylesheet(CRAFT_FONTS_LINK_ID);
      document.documentElement.removeAttribute('data-menu');
      document.body.classList.remove(...PUBLIC_BODY_CLASSES, ...TRANSIENT_CRAFT_BODY_CLASSES);
      document.body.style.overflow = '';
      cleanupCraftScope(document.body);
      return undefined;
    }

    ensureHeadStylesheet(
      CRAFT_FONTS_LINK_ID,
      'https://fonts.googleapis.com/css2?family=Oswald:wght@500&family=Roboto:wght@400;500;700&display=swap'
    );
    ensureHeadStylesheet(CRAFT_THEME_LINK_ID, '/craft/css/craft-theme.css');

    document.documentElement.setAttribute('data-menu', 'leftalign');
    document.body.classList.add(...PUBLIC_BODY_CLASSES);

    if (isHomeRoute) {
      document.body.classList.add('home');
    } else {
      document.body.classList.remove('home');
    }

    // Ensure mobile menu drawer state resets cleanly on every route transition
    document.body.classList.remove('js-nav', 'modalview');

    return undefined;
  }, [isAdminRoute, isHomeRoute, location.pathname]);

  // Cleanup on provider unmount
  useEffect(() => {
    return () => {
      removeHeadStylesheet(CRAFT_THEME_LINK_ID);
      removeHeadStylesheet(CRAFT_FONTS_LINK_ID);
      document.documentElement.removeAttribute('data-menu');
      document.body.classList.remove(...PUBLIC_BODY_CLASSES, ...TRANSIENT_CRAFT_BODY_CLASSES);
    };
  }, []);

  // Trigger once-per-session Craft plugin loading when entering public routes
  useEffect(() => {
    if (!isAdminRoute) loadCraftScripts().catch(() => {});
  }, [isAdminRoute]);

  // Loading screen: logo terisi 3 detik (animasi CSS), lalu memudar ke beranda
  useEffect(() => {
    if (!showLoader) return undefined;
    markLoftloaderShown();

    // Pengaman bila logo gagal dimuat atau animasi tidak berjalan
    const maxTimer = window.setTimeout(() => setDismissLoader(true), LOADER_MAX_WAIT);
    return () => window.clearTimeout(maxTimer);
  }, [showLoader]);

  useEffect(() => {
    if (!dismissLoader) return undefined;
    document.body.classList.add('loaded');
    const unmountTimer = window.setTimeout(() => setShowLoader(false), 480);
    return () => window.clearTimeout(unmountTimer);
  }, [dismissLoader]);

  return (
    <>
      {!isAdminRoute && showLoader && (
        <div
          id="himar-loader"
          className={`${isLogoReady ? 'is-filling' : ''} ${dismissLoader ? 'is-dismissed' : ''}`}
          role="status"
          aria-label="Memuat Himar Coffee"
        >
          <div className="himar-loader-logo">
            <img
              src="/logo/himar-emblem.webp"
              alt=""
              className="himar-loader-base"
              onLoad={() => setIsLogoReady(true)}
            />
            <img
              src="/logo/himar-emblem.webp"
              alt=""
              className="himar-loader-fill"
              onAnimationEnd={() => setDismissLoader(true)}
            />
          </div>
        </div>
      )}
      {children}
    </>
  );
}
