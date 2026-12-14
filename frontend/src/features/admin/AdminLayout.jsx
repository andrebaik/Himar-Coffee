import React, { useEffect, useRef, useState } from 'react';
import { NavLink, useNavigate, Link } from 'react-router-dom';
import {
  Coffee,
  CalendarDays,
  BarChart3,
  MessageSquare,
  ReceiptText,
  HandPlatter,
  QrCode,
  LogOut,
  Menu,
  X,
  ExternalLink,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { useAuth } from './AuthProvider.jsx';
import HimarEmblem from '../../components/fx/HimarEmblem.jsx';
import HimarWordmark from '../../components/fx/HimarWordmark.jsx';

const RAIL_STORAGE_KEY = 'himar_admin_rail_collapsed';

const NAV_GROUPS = [
  {
    label: 'Kedai',
    items: [
      { name: 'Kasir', path: '/adminhimar/kasir', icon: HandPlatter },
      { name: 'Pesanan masuk', path: '/adminhimar/orders', icon: ReceiptText },
      { name: 'Meja & QR', path: '/adminhimar/meja', icon: QrCode },
    ],
  },
  {
    label: 'Katalog',
    items: [
      { name: 'Katalog menu', path: '/adminhimar/menus', icon: Coffee },
      { name: 'Jadwal event', path: '/adminhimar/events', icon: CalendarDays },
    ],
  },
  {
    label: 'Pantauan',
    items: [
      { name: 'Dasbor penjualan', path: '/adminhimar/dashboard', icon: BarChart3 },
      { name: 'Riwayat chat', path: '/adminhimar/chat-logs', icon: MessageSquare },
    ],
  },
];

const readCollapsedPref = () => {
  try {
    return localStorage.getItem(RAIL_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
};

export default function AdminLayout({
  children,
  title = 'Panel admin',
  description,
  meta,
  actions,
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(readCollapsedPref);
  const triggerRef = useRef(null);
  const closeBtnRef = useRef(null);
  const wasOpenRef = useRef(false);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(RAIL_STORAGE_KEY, next ? '1' : '0');
      } catch {
        // Abaikan bila storage browser tidak tersedia.
      }
      return next;
    });
  };

  useEffect(() => {
    if (!drawerOpen) {
      if (wasOpenRef.current) {
        wasOpenRef.current = false;
        triggerRef.current?.focus();
      }
      return undefined;
    }

    wasOpenRef.current = true;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const frame = requestAnimationFrame(() => closeBtnRef.current?.focus());
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setDrawerOpen(false);
    };
    document.addEventListener('keydown', closeOnEscape);

    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('keydown', closeOnEscape);
      document.body.style.overflow = prevOverflow;
    };
  }, [drawerOpen]);

  const handleLogout = () => {
    logout();
    navigate('/adminhimar/login');
  };

  const renderNavContent = ({ isCompact }) => (
    <>
      <div
        className={`flex items-center border-b border-line ${
          isCompact ? 'justify-center px-3 py-5' : 'justify-between gap-3 px-5 py-5'
        }`}
      >
        <Link
          to="/adminhimar/kasir"
          onClick={() => setDrawerOpen(false)}
          className="inline-flex min-h-11 items-center gap-3 text-sand"
          aria-label="Himar Coffee, ke papan kasir"
          title={isCompact ? 'Himar Coffee' : undefined}
        >
          <HimarEmblem title="" className="h-9 w-auto shrink-0" />
          {!isCompact && (
            <span className="flex flex-col">
              <HimarWordmark title="" className="h-4 w-auto" />
              <span className="mt-1 text-xs font-medium text-husk">Ruang kerja</span>
            </span>
          )}
        </Link>

        {!isCompact && (
          <button
            ref={closeBtnRef}
            type="button"
            onClick={() => setDrawerOpen(false)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line-strong text-sand transition hover:border-sand hover:bg-sand/10 lg:hidden"
            aria-label="Tutup navigasi admin"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        )}
      </div>

      <nav
        className={`flex-1 overflow-y-auto ${isCompact ? 'px-2.5 py-5' : 'px-3.5 py-5'}`}
        aria-label="Navigasi admin"
      >
        <div className={isCompact ? 'space-y-4' : 'space-y-6'}>
          {NAV_GROUPS.map((group, groupIdx) => (
            <div
              key={group.label}
              className={isCompact && groupIdx > 0 ? 'border-t border-line pt-4' : ''}
            >
              {!isCompact && (
                <p className="px-3 text-xs font-medium text-husk">{group.label}</p>
              )}
              <ul className={isCompact ? 'grid gap-1.5' : 'mt-2 grid gap-1'}>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.path}>
                      <NavLink
                        to={item.path}
                        onClick={() => setDrawerOpen(false)}
                        title={isCompact ? item.name : undefined}
                        aria-label={isCompact ? item.name : undefined}
                        className={({ isActive }) =>
                          `relative flex min-h-11 items-center rounded-2xl transition-colors duration-200 ${
                            isCompact ? 'justify-center px-0' : 'gap-3 px-3.5'
                          } ${
                            isActive
                              ? 'bg-crema font-semibold text-sand'
                              : 'text-husk hover:bg-crema/55 hover:text-foam'
                          }`
                        }
                      >
                        {({ isActive }) => (
                          <>
                            {isCompact && isActive && (
                              <span
                                aria-hidden="true"
                                className="absolute left-1 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rotate-45 bg-facet"
                              />
                            )}
                            <Icon className="h-[1.125rem] w-[1.125rem] shrink-0" aria-hidden="true" />
                            {!isCompact && (
                              <>
                                <span className="flex-1 truncate text-sm">{item.name}</span>
                                {isActive && (
                                  <span
                                    aria-hidden="true"
                                    className="h-1.5 w-1.5 shrink-0 rotate-45 bg-facet"
                                  />
                                )}
                              </>
                            )}
                          </>
                        )}
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </nav>

      <div className={`border-t border-line ${isCompact ? 'px-2.5 py-4' : 'px-4 py-4'}`}>
        {!isCompact && (
          <div className="mb-3 rounded-2xl bg-roast/75 px-3.5 py-2.5">
            <p className="text-xs text-husk">Masuk sebagai</p>
            <p className="mt-0.5 truncate text-sm font-medium text-foam">
              {user?.email || 'Admin Himar'}
            </p>
          </div>
        )}

        <div className="grid gap-1">
          <Link
            to="/"
            target="_blank"
            rel="noopener noreferrer"
            title={isCompact ? 'Lihat web publik' : undefined}
            aria-label={isCompact ? 'Lihat web publik' : undefined}
            className={`flex min-h-11 items-center rounded-2xl text-sm text-husk transition-colors hover:bg-crema/55 hover:text-foam ${
              isCompact ? 'justify-center px-0' : 'gap-3 px-3.5'
            }`}
          >
            <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!isCompact && <span>Web publik</span>}
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            title={isCompact ? 'Keluar' : undefined}
            aria-label={isCompact ? 'Keluar' : undefined}
            className={`flex min-h-11 items-center rounded-2xl text-left text-sm font-medium text-sand transition-colors hover:bg-crema/55 hover:text-foam ${
              isCompact ? 'justify-center px-0' : 'gap-3 px-3.5'
            }`}
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!isCompact && <span>Keluar</span>}
          </button>

          <button
            type="button"
            onClick={toggleCollapsed}
            aria-expanded={!collapsed}
            aria-label={collapsed ? 'Perluas navigasi admin' : 'Ciutkan navigasi admin'}
            title={collapsed ? 'Perluas navigasi' : 'Ciutkan navigasi'}
            className={`mt-1 hidden min-h-11 items-center rounded-2xl border border-line text-sm text-husk transition-colors hover:border-line-strong hover:text-sand lg:flex ${
              isCompact ? 'justify-center px-0' : 'gap-3 px-3.5'
            }`}
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <>
                <PanelLeftClose className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Ciutkan menu</span>
              </>
            )}
          </button>
        </div>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-roast text-foam lg:flex">
      <a
        href="#admin-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-sand focus:px-5 focus:py-3 focus:text-sm focus:font-semibold focus:text-roast"
      >
        Langsung ke isi
      </a>

      {/* Bilah atas HP dan tablet */}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-line bg-roast-deep/95 px-4 backdrop-blur-sm sm:px-6 lg:hidden">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            to="/adminhimar/kasir"
            className="inline-flex min-h-11 shrink-0 items-center text-sand"
            aria-label="Himar Coffee, ke papan kasir"
          >
            <HimarEmblem title="" className="h-8 w-auto" />
          </Link>
          <span aria-hidden="true" className="h-5 w-px shrink-0 bg-line-strong" />
          <p className="truncate text-sm font-semibold text-foam">{title}</p>
        </div>

        <button
          ref={triggerRef}
          type="button"
          onClick={() => setDrawerOpen((open) => !open)}
          aria-expanded={drawerOpen}
          aria-controls="admin-mobile-drawer"
          className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-line-strong px-4 text-sm font-semibold text-sand transition hover:border-sand hover:bg-sand/[0.06]"
        >
          <Menu className="h-4 w-4" aria-hidden="true" />
          Menu
        </button>
      </header>

      {/* Laci navigasi HP dan tablet */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="presentation">
          <button
            type="button"
            className="fixed inset-0 bg-roast-deep/75 backdrop-blur-[2px]"
            onClick={() => setDrawerOpen(false)}
            aria-label="Tutup navigasi admin"
          />
          <aside
            id="admin-mobile-drawer"
            aria-label="Navigasi admin"
            className="relative z-10 flex h-full w-[min(18.5rem,86vw)] flex-col border-r border-line bg-roast-deep text-foam shadow-[0_32px_80px_-16px_rgba(24,15,10,0.95)]"
          >
            {renderNavContent({ isCompact: false })}
          </aside>
        </div>
      )}

      {/* Sidebar desktop */}
      <aside
        aria-label="Navigasi samping admin"
        className={`hidden shrink-0 flex-col border-r border-line bg-roast-deep text-foam transition-[width] duration-200 lg:sticky lg:top-0 lg:flex lg:h-screen ${
          collapsed ? 'lg:w-[4.75rem]' : 'lg:w-[16.5rem]'
        }`}
      >
        {renderNavContent({ isCompact: collapsed })}
      </aside>

      <main id="admin-main" tabIndex={-1} className="min-w-0 flex-1 outline-none">
        <div className="mx-auto w-full max-w-[84rem] px-4 pb-12 pt-6 sm:px-6 lg:px-10 lg:py-9">
          <header className="mb-7 flex flex-col gap-4 border-b border-line pb-6 sm:mb-8 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0">
              <h1 className="headline text-[clamp(1.75rem,3.2vw,2.5rem)] leading-tight">{title}</h1>
              {description && (
                <p className="mt-2 max-w-[68ch] text-sm leading-6 text-husk">{description}</p>
              )}
              {meta && (
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-husk">
                  {meta}
                </div>
              )}
            </div>
            {actions && (
              <div className="flex flex-wrap items-center gap-2.5 lg:shrink-0">{actions}</div>
            )}
          </header>

          {children}
        </div>
      </main>
    </div>
  );
}
