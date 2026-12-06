import React, { useEffect, useRef, useState } from 'react';

const MINIMUM_DISPLAY_TIME = 1100;
const EXIT_DURATION = 720;

export default function LoadingScreen() {
  const [visible, setVisible] = useState(true);
  const [exiting, setExiting] = useState(false);
  const logoRef = useRef(null);

  useEffect(() => {
    let exitTimer;
    const startTimer = window.setTimeout(() => {
      const logo = logoRef.current;
      const navbarLogo = document.querySelector('[data-navbar-logo]');

      if (logo && navbarLogo) {
        const from = logo.getBoundingClientRect();
        const to = navbarLogo.getBoundingClientRect();
        logo.style.setProperty('--logo-shift-x', `${to.left + to.width / 2 - (from.left + from.width / 2)}px`);
        logo.style.setProperty('--logo-shift-y', `${to.top + to.height / 2 - (from.top + from.height / 2)}px`);
        logo.style.setProperty('--logo-scale', `${Math.min(to.width / from.width, to.height / from.height)}`);
      }

      setExiting(true);
      exitTimer = window.setTimeout(() => setVisible(false), EXIT_DURATION);
    }, MINIMUM_DISPLAY_TIME);

    return () => {
      window.clearTimeout(startTimer);
      window.clearTimeout(exitTimer);
    };
  }, []);

  if (!visible) return null;

  return (
    <div className={`loading-screen${exiting ? ' loading-screen-exiting' : ''}`} role="status" aria-live="polite" aria-label="Memuat Himar Coffee">
      <div className="loading-content">
        <div
          ref={logoRef}
          className={`loading-logo-wrap${exiting ? ' loading-logo-transition' : ''}`}
        >
          <img src="/logo-himar-mark.png" alt="Himar Coffee" className="loading-logo" />
        </div>
        <p className={`loading-brand${exiting ? ' loading-copy-exiting' : ''}`}>Himar Coffee</p>
        <span className={`loading-dots${exiting ? ' loading-copy-exiting' : ''}`} aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
      </div>
    </div>
  );
}
