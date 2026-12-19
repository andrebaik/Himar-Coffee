import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import Navbar from './Navbar.jsx';
import Footer from './Footer.jsx';
import MobileBar from './MobileBar.jsx';
import CartDrawer from '../features/cart/CartDrawer.jsx';
import TableBanner from '../features/table/TableBanner.jsx';
import ChatWidget from '../features/chat/ChatWidget.jsx';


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

  return (
    <div className="site-shell flex min-h-screen flex-col">
      <ScrollToHash />
      {/* Di atas navbar sticky dan ikut tergulung, jadi --nav-offset dan chip Menu tidak terganggu */}
      <TableBanner />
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
