import React, { useEffect, useRef, useState } from 'react';
import { NavLink, useNavigate, Link } from 'react-router-dom';
import useAdminTheme from './useAdminTheme.js';
import {
  Coffee,
  CalendarDays,
  Images,
  BarChart3,
  MessageSquare,
  ReceiptText,
  HandPlatter,
  QrCode,
  Settings2,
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
      { name: 'Galeri', path: '/adminhimar/galeri', icon: Images },
    ],
  },
  {
    label: 'Pantauan',
    items: [
      { name: 'Dasbor penjualan', path: '/adminhimar/dashboard', icon: BarChart3 },
      { name: 'Riwayat chat', path: '/adminhimar/chat-logs', icon: MessageSquare },
      { name: 'Pengaturan', path: '/adminhimar/pengaturan', icon: Settings2 },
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
  // `description` sengaja tidak dirender lagi (spec: tanpa paragraf penjelasan di bawah judul).
  meta,
  actions,
  mobileAction,
}) {
  useAdminTheme();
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
        className={`flex h-14 shrink-0 items-center border-b border-line ${
          isCompact ? 'justify-center px-2' : 'justify-between gap-3 px-4'
        }`}
      >
        <Link
          to="/adminhimar/kasir"
          onClick={() => setDrawerOpen(false)}
          className="inline-flex min-h-10 items-center gap-2.5 text-sand"
          aria-label="Himar Coffee, ke papan kasir"
          title={isCompact ? 'Himar Coffee' : undefined}
        >
          <HimarEmblem title="" className="h-7 w-auto shrink-0" />
          {!isCompact && <HimarWordmark title="" className="h-3.5 w-auto" />}
        </Link>

        {!isCompact && (
          <button
            ref={closeBtnRef}
            type="button"
            onClick={() => setDrawerOpen(false)}
            className="adm-icon-btn lg:hidden"
            aria-label="Tutup navigasi admin"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        )}
      </div>

      <nav className={`flex-1 overflow-y-auto py-3 ${isCompact ? 'px-2' : 'px-2.5'}`} aria-label="Navigasi admin">
        {NAV_GROUPS.map((group, groupIdx) => (
          <div key={group.label} className={groupIdx > 0 ? 'mt-3 border-t border-line pt-3' : ''}>
            {!isCompact && <p className="px-2.5 pb-1 text-xs text-husk/80">{group.label}</p>}
            <ul className="grid gap-px">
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
                        `relative flex min-h-10 items-center rounded-md text-sm transition-colors duration-150 ${
                          isCompact ? 'justify-center' : 'gap-2.5 px-2.5'
                        } ${
                          isActive
                            ? 'bg-crema font-semibold text-foam before:absolute before:inset-y-2 before:left-0 before:w-0.5 before:rounded-full before:bg-sand'
                            : 'text-husk hover:bg-crema/60 hover:text-foam'
                        }`
                      }
                    >
                      <Icon className="h-[1.125rem] w-[1.125rem] shrink-0" aria-hidden="true" />
                      {!isCompact && <span className="truncate">{item.name}</span>}
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className={`shrink-0 border-t border-line py-2 ${isCompact ? 'px-2' : 'px-2.5'}`}>
        {!isCompact && (
          <p className="truncate px-2.5 pb-1 pt-1 text-xs text-husk" title={user?.email || undefined}>
            {user?.email || 'Admin Himar'}
          </p>
        )}
        <div className="grid gap-px">
          <Link
            to="/"
            target="_blank"
            rel="noopener noreferrer"
            title={isCompact ? 'Lihat web publik' : undefined}
            aria-label={isCompact ? 'Lihat web publik' : undefined}
            className={`flex min-h-10 items-center rounded-md text-sm text-husk transition-colors hover:bg-crema/60 hover:text-foam ${
              isCompact ? 'justify-center' : 'gap-2.5 px-2.5'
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
            className={`flex min-h-10 items-center rounded-md text-left text-sm text-husk transition-colors hover:bg-crema/60 hover:text-foam ${
              isCompact ? 'justify-center' : 'gap-2.5 px-2.5'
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
            className={`hidden min-h-10 items-center rounded-md text-sm text-husk transition-colors hover:bg-crema/60 hover:text-foam lg:flex ${
              isCompact ? 'justify-center' : 'gap-2.5 px-2.5'
            }`}
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <>
                <PanelLeftClose className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Ciutkan</span>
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
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-md focus:bg-sand focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-roast"
      >
        Langsung ke isi
      </a>

      {/* Bar atas HP dan tablet kecil: menu, judul, satu aksi. */}
      <header
        data-adm-bar
        className="admin-dark sticky top-0 z-30 flex h-14 items-center gap-1 border-b border-line bg-roast-deep/95 text-foam pl-1 pr-2 backdrop-blur-sm lg:hidden"
      >
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setDrawerOpen((open) => !open)}
          aria-expanded={drawerOpen}
          aria-controls="admin-mobile-drawer"
          aria-label="Buka navigasi admin"
          className="adm-icon-btn"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
        <p className="min-w-0 flex-1 truncate text-base font-semibold text-foam">{title}</p>
        {mobileAction && <div className="flex shrink-0 items-center">{mobileAction}</div>}
      </header>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="presentation">
          <button
            type="button"
            className="fixed inset-0 bg-[var(--adm-scrim)]"
            onClick={() => setDrawerOpen(false)}
            aria-label="Tutup navigasi admin"
          />
          <aside
            id="admin-mobile-drawer"
            aria-label="Navigasi admin"
            className="admin-dark relative z-10 flex h-full w-[min(16rem,82vw)] flex-col border-r border-line bg-roast-deep text-foam"
          >
            {renderNavContent({ isCompact: false })}
          </aside>
        </div>
      )}

      <aside
        aria-label="Navigasi samping admin"
        className={`admin-dark hidden shrink-0 flex-col border-r border-line bg-roast-deep text-foam transition-[width] duration-200 lg:sticky lg:top-0 lg:flex lg:h-screen ${
          collapsed ? 'lg:w-16' : 'lg:w-[13.75rem]'
        }`}
      >
        {renderNavContent({ isCompact: collapsed })}
      </aside>

      <main id="admin-main" tabIndex={-1} className="min-w-0 flex-1 outline-none">
        <div className="mx-auto w-full max-w-[90rem] px-4 pb-10 pt-4 sm:px-6 lg:px-8 lg:pt-0">
          <div
            data-adm-head
            className={`${meta || actions ? 'flex' : 'hidden lg:flex'} min-h-14 flex-wrap items-center gap-x-4 gap-y-2 pb-4 lg:min-h-[4.25rem] lg:flex-nowrap lg:border-b lg:border-line lg:py-3`}
          >
            <div className="hidden min-w-0 items-baseline gap-x-4 lg:flex">
              <h1 className="shrink-0 text-2xl font-bold leading-tight text-foam">{title}</h1>
              {meta && (
                <div className="flex min-w-0 items-center gap-x-3 truncate text-sm tabular-nums text-husk">{meta}</div>
              )}
            </div>
            {meta && (
              <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-sm tabular-nums text-husk lg:hidden">
                {meta}
              </div>
            )}
            {actions && (
              <div className="ml-auto flex max-w-full flex-wrap items-center gap-2 lg:shrink-0">{actions}</div>
            )}
          </div>
          <h1 className="sr-only lg:hidden">{title}</h1>

          <div className="lg:pt-5">{children}</div>
        </div>
      </main>
    </div>
  );
}
