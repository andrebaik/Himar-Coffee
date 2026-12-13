import React, { useEffect, useState } from 'react';
import { NavLink, useNavigate, Link } from 'react-router-dom';
import { Coffee, CalendarDays, BarChart3, MessageSquare, ReceiptText, HandPlatter, QrCode, LogOut, Menu, X, ExternalLink } from 'lucide-react';
import { useAuth } from './AuthProvider.jsx';
import HimarEmblem from '../../components/fx/HimarEmblem.jsx';

const navItems = [
  { name: 'Kasir', path: '/adminhimar/kasir', icon: HandPlatter },
  { name: 'Pesanan masuk', path: '/adminhimar/orders', icon: ReceiptText },
  { name: 'Meja & QR', path: '/adminhimar/meja', icon: QrCode },
  { name: 'Katalog menu', path: '/adminhimar/menus', icon: Coffee },
  { name: 'Jadwal event', path: '/adminhimar/events', icon: CalendarDays },
  { name: 'Dasbor penjualan', path: '/adminhimar/dashboard', icon: BarChart3 },
  { name: 'Riwayat chat', path: '/adminhimar/chat-logs', icon: MessageSquare },
];

export default function AdminLayout({ children, title = 'Panel admin' }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  useEffect(() => {
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setIsSidebarOpen(false);
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/adminhimar/login');
  };

  return (
    <div className="min-h-screen bg-roast text-foam md:flex">
      <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between border-b border-line-strong bg-roast-deep px-4 text-foam md:hidden">
        <div className="flex items-center gap-3">
          <HimarEmblem title="" className="h-9 w-auto text-sand" />
          <div>
            <p className="font-semibold [font-stretch:110%] text-xl leading-none">Himar Coffee</p>
            <p className="mt-1 text-[0.6rem] font-bold text-sand">Ruang kerja admin</p>
          </div>
        </div>
        <button type="button" onClick={() => setIsSidebarOpen((open) => !open)} className="inline-flex min-h-11 min-w-11 items-center justify-center border border-line-strong/25" aria-label={isSidebarOpen ? 'Tutup navigasi admin' : 'Buka navigasi admin'} aria-expanded={isSidebarOpen} aria-controls="admin-sidebar">
          {isSidebarOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
        </button>
      </header>

      {isSidebarOpen && <button type="button" className="fixed inset-0 z-40 bg-roast-deep/60 md:hidden" onClick={() => setIsSidebarOpen(false)} aria-label="Tutup navigasi admin" />}

      <aside id="admin-sidebar" className={`fixed inset-y-0 left-0 z-50 flex w-[18rem] flex-col bg-roast-deep text-foam transition-transform duration-200 md:sticky md:top-0 md:h-screen md:translate-x-0 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="border-b border-line-strong/15 px-6 py-7">
          <Link to="/adminhimar/orders" className="flex items-center gap-3.5" onClick={() => setIsSidebarOpen(false)}>
            <HimarEmblem title="" className="h-11 w-auto shrink-0 text-sand" />
            <span>
              <span className="block font-semibold [font-stretch:110%] text-xl leading-none">Himar Coffee</span>
              <span className="mt-2 block text-[0.6rem] font-bold text-sand">Ruang kerja admin</span>
            </span>
          </Link>
        </div>

        <nav className="flex-1 px-4 py-6" aria-label="Navigasi admin">
          <p className="px-3 text-xs font-bold text-foam/42">Kelola</p>
          <div className="mt-3 grid gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={() => setIsSidebarOpen(false)}
                  className={({ isActive }) => `flex min-h-12 items-center gap-3 border-l-2 px-3 text-sm transition ${isActive ? 'border-sand bg-crema/8 text-foam' : 'border-transparent text-foam/62 hover:border-sand/60 hover:text-foam'}`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {item.name}
                </NavLink>
              );
            })}
          </div>
        </nav>

        <div className="border-t border-line-strong/12 px-5 py-5">
          <p className="text-xs font-bold text-foam/42">Masuk sebagai</p>
          <p className="mt-2 truncate text-sm text-foam">{user?.email || 'Admin Himar'}</p>
          <div className="mt-5 grid gap-1">
            <Link to="/" target="_blank" className="flex min-h-11 items-center gap-2 text-xs text-foam/62 transition hover:text-foam">
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              Lihat web publik
            </Link>
            <button type="button" onClick={handleLogout} className="flex min-h-11 items-center gap-2 text-left text-xs text-sand transition hover:text-foam">
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Keluar
            </button>
          </div>
        </div>
      </aside>

      <main className="min-w-0 flex-1">
        <header className="hidden min-h-20 items-center justify-between border-b border-line-strong bg-crema px-8 md:flex">
          <div>
            <p className="text-xs font-bold text-facet">Himar Coffee Garut</p>
            <h1 className="mt-2 text-3xl leading-none text-foam">{title}</h1>
          </div>
          <p className="text-xs text-husk">Atur hal yang pelanggan lihat di web publik.</p>
        </header>
        <div className="p-4 md:p-8">{children}</div>
      </main>
    </div>
  );
}
