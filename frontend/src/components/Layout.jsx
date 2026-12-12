import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import Navbar from './Navbar.jsx';
import Footer from './Footer.jsx';
import MobileBar from './MobileBar.jsx';
import CartDrawer from '../features/cart/CartDrawer.jsx';
import ChatWidget from '../features/chat/ChatWidget.jsx';

// Rute yang sudah memakai tema malam. Rute lain tetap di tema terang lama
// sampai fase migrasinya, supaya tidak ada halaman yang tak terbaca.
const NIGHT_ROUTES = ['/', '/menu', '/checkout'];
const isNight = (path) => NIGHT_ROUTES.includes(path) || path.startsWith('/order/');

// React Router tidak men-scroll otomatis ke anchor (#kunjungi).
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

export default function Layout({ children }) {
  const { pathname } = useLocation();
  const theme = isNight(pathname) ? 'night' : 'legacy';

  return (
    <div className="site-shell flex min-h-screen flex-col" data-theme={theme}>
      <ScrollToHash />
      <Navbar />
      <main key={pathname} className="page-enter flex-1">
        {children}
      </main>
      <Footer />
      <MobileBar />
      <CartDrawer />
      <ChatWidget />
    </div>
  );
}
