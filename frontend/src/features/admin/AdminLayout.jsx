import React, { useEffect, useState } from 'react';
import { NavLink, useNavigate, Link } from 'react-router-dom';
import {
  BarChart3,
  CalendarDays,
  Coffee,
  ExternalLink,
  LogOut,
  Menu,
  MessageSquare,
  X,
} from 'lucide-react';
import { useAuth } from './AuthProvider.jsx';

const navItems = [
  { name: 'Katalog menu', path: '/admin/menus', icon: Coffee },
  { name: 'Jadwal event', path: '/admin/events', icon: CalendarDays },
  { name: 'Dasbor penjualan', path: '/admin/dashboard', icon: BarChart3 },
  { name: 'Riwayat chat', path: '/admin/chat-logs', icon: MessageSquare },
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
    navigate('/admin/login');
  };

  return (
    <div className="min-h-screen bg-cream text-espresso md:flex">
      <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between border-b border-line bg-cream/85 px-4 backdrop-blur-xl md:hidden">
        <Link to="/admin/menus" className="flex items-center gap-2.5">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-espresso p-1">
            <img src="/logo-himar-mark.png" alt="" className="h-full w-full object-contain" />
          </span>
          <span>
            <span className="block font-display text-lg leading-none text-espresso">
              Himar Coffee
            </span>
            <span className="mt-1 block text-[0.56rem] font-semibold uppercase tracking-[0.18em] text-sage">
              Ruang kerja admin
            </span>
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setIsSidebarOpen((open) => !open)}
          className="icon-btn h-11 w-11"
          aria-label={isSidebarOpen ? 'Tutup navigasi admin' : 'Buka navigasi admin'}
          aria-expanded={isSidebarOpen}
          aria-controls="admin-sidebar"
        >
          {isSidebarOpen ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </header>

      {isSidebarOpen && (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-espresso/55 backdrop-blur-sm md:hidden"
          onClick={() => setIsSidebarOpen(false)}
          aria-label="Tutup navigasi admin"
        />
      )}

      <aside
        id="admin-sidebar"
        className={`fixed inset-y-0 left-0 z-50 flex w-[18rem] flex-col overflow-hidden bg-espresso text-cream transition-transform duration-300 md:sticky md:top-0 md:h-screen md:translate-x-0 ${
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div
          className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-terracotta/25 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 -left-16 h-56 w-56 rounded-full bg-sage/20 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative border-b border-cream/10 px-5 py-6">
          <Link
            to="/admin/menus"
            className="flex items-center gap-3"
            onClick={() => setIsSidebarOpen(false)}
          >
            <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-espresso p-1 shadow-soft">
              <img src="/logo-himar-mark.png" alt="" className="h-full w-full object-contain" />
            </span>
            <span>
              <span className="block font-display text-xl leading-none">Himar Coffee</span>
              <span className="mt-1.5 block text-[0.56rem] font-semibold uppercase tracking-[0.2em] text-cream/50">
                Ruang kerja admin
              </span>
            </span>
          </Link>
        </div>

        <nav className="relative flex-1 overflow-y-auto px-3 py-6" aria-label="Navigasi admin">
          <p className="px-3 text-[0.6rem] font-semibold uppercase tracking-[0.18em] text-cream/35">
            Kelola
          </p>
          <div className="mt-3 grid gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={() => setIsSidebarOpen(false)}
                  className={({ isActive }) =>
                    `group flex min-h-12 items-center gap-3 rounded-xl px-3 text-sm font-medium transition ${
                      isActive
                        ? 'bg-cream/12 text-cream shadow-soft'
                        : 'text-cream/60 hover:bg-cream/[0.06] hover:text-cream'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span
                        className={`flex h-8 w-8 items-center justify-center rounded-lg transition ${
                          isActive
                            ? 'bg-terracotta text-white'
                            : 'bg-cream/[0.06] text-cream/60 group-hover:text-cream'
                        }`}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      {item.name}
                      {isActive && (
                        <span
                          className="ml-auto h-1.5 w-1.5 rounded-full bg-terracotta"
                          aria-hidden="true"
                        />
                      )}
                    </>
                  )}
                </NavLink>
              );
            })}
          </div>
        </nav>

        <div className="relative border-t border-cream/10 px-4 py-5">
          <div className="flex items-center gap-3 rounded-2xl bg-cream/[0.06] p-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sage/25 text-sm font-semibold uppercase text-cream">
              {(user?.email || 'A').slice(0, 1)}
            </span>
            <div className="min-w-0">
              <p className="text-[0.56rem] font-semibold uppercase tracking-[0.16em] text-cream/40">
                Masuk sebagai
              </p>
              <p className="mt-0.5 truncate text-xs text-cream/85">
                {user?.email || 'Admin Himar'}
              </p>
            </div>
          </div>

          <div className="mt-3 grid gap-0.5">
            <Link
              to="/"
              target="_blank"
              className="flex min-h-11 items-center gap-2.5 rounded-xl px-3 text-xs text-cream/60 transition hover:bg-cream/[0.06] hover:text-cream"
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              Lihat web publik
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="flex min-h-11 items-center gap-2.5 rounded-xl px-3 text-left text-xs text-[#f0b8a6] transition hover:bg-terracotta/15 hover:text-white"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Keluar
            </button>
          </div>
        </div>
      </aside>

      <main className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 hidden items-end justify-between gap-6 border-b border-line bg-cream/80 px-8 py-6 backdrop-blur-xl md:flex">
          <div>
            <p className="text-[0.6rem] font-semibold uppercase tracking-[0.2em] text-sage">
              Himar Coffee Garut
            </p>
            <h1 className="mt-1.5 font-display text-3xl leading-none text-espresso">{title}</h1>
          </div>
          <p className="max-w-xs text-right text-xs leading-5 text-muted">
            Atur hal yang pelanggan lihat di web publik.
          </p>
        </header>
        <div className="p-4 pb-16 md:p-8 md:pb-16">{children}</div>
      </main>
    </div>
  );
}
