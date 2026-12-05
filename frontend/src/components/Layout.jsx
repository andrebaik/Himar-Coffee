import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import Navbar from './Navbar.jsx';
import Footer from './Footer.jsx';
import CartDrawer from '../features/cart/CartDrawer.jsx';
import ChatWidget from '../features/chat/ChatWidget.jsx';

// React Router tidak men-scroll otomatis ke anchor (#kunjungi). Komponen ini
// menjalankan scroll setiap ada navigasi yang membawa hash, termasuk saat
// pengguna mengklik ulang tautan yang sama.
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
  }, [pathname, hash]);

  return null;
}

function ScrollProgressBar() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const updateProgress = () => {
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      if (maxScroll <= 0) {
        setProgress(0);
        return;
      }
      setProgress(Math.min(1, Math.max(0, window.scrollY / maxScroll)));
    };

    updateProgress();
    window.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress, { passive: true });

    return () => {
      window.removeEventListener('scroll', updateProgress);
      window.removeEventListener('resize', updateProgress);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[2px] origin-left bg-[#b5451d] transition-transform duration-75"
      style={{ transform: `scaleX(${progress})` }}
    />
  );
}

export default function Layout({ children }) {
  const { pathname } = useLocation();

  return (
    <div className="site-shell flex min-h-screen flex-col text-[#1a110c]">
      <ScrollToHash />
      <ScrollProgressBar />
      <Navbar />
      <main key={pathname} className="page-enter flex-1">
        {children}
      </main>
      <Footer />
      <CartDrawer />
      <ChatWidget />
    </div>
  );
}
