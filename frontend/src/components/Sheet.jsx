import React from 'react';
import { Drawer } from 'vaul';
import { X } from 'lucide-react';
import useMediaQuery from '../lib/useMediaQuery.js';
import HimarEmblem from './fx/HimarEmblem.jsx';

/** Pegangan rotan di atas keranjang: batang gelap dililit rotan terang. */
function BasketHandle() {
  return (
    <svg aria-hidden="true" viewBox="0 0 200 46" className="basket-handle w-3/5 max-w-64" fill="none">
      <path d="M26 46 C 26 0, 174 0, 174 46" stroke="#6b4220" strokeWidth="13" strokeLinecap="round" />
      <path d="M26 46 C 26 0, 174 0, 174 46" stroke="#c99558" strokeWidth="8" strokeLinecap="round" strokeDasharray="7 4" />
    </svg>
  );
}

/**
 * Sheet responsif (pola drawer 21st.dev/shadcn di atas vaul):
 * HP → muncul dari bawah, bisa ditarik turun untuk menutup.
 * Desktop → panel melayang di kanan.
 * tone="basket" → panel berbentuk keranjang piknik rotan (dipakai keranjang belanja): pegangan rotan,
 * bibir rotan dipilin, kain kotak-kotak terlipat, alas kain terang tempat isi, dan dua tutup yang
 * terbuka ke kiri dan kanan saat panel muncul.
 */
export default function Sheet({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  desktopWidth = '28rem',
  hideTitle = false,
  tone = 'night',
}) {
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const direction = isDesktop ? 'right' : 'bottom';
  const basket = tone === 'basket';

  const placement = isDesktop ? 'bottom-3 right-3 top-3' : 'inset-x-0 bottom-0 max-h-[92dvh]';
  const nightFrame = isDesktop
    ? 'overflow-hidden rounded-[var(--radius-sheet)] border border-line-strong bg-crema text-foam shadow-[0_32px_80px_-16px_rgba(24,15,10,0.95),0_0_0_1px_rgba(24,15,10,0.6)]'
    : 'overflow-hidden rounded-t-[var(--radius-sheet)] border-t border-line bg-crema text-foam';

  const content = (
    <>
      <div
        className={`flex shrink-0 items-start justify-between gap-4 px-5 pb-3 lg:px-7 ${basket ? 'pt-6' : 'pt-4 lg:pt-6'} ${hideTitle ? 'sr-only' : ''}`}
      >
        <div className="flex items-center gap-3">
          {basket && (
            <span aria-hidden="true" className="basket-stamp inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-roast/70 text-roast/80">
              <HimarEmblem className="h-6 w-auto" title="" />
            </span>
          )}
          <div>
            <Drawer.Title className={`headline text-2xl ${basket ? 'text-roast' : ''}`}>{title}</Drawer.Title>
            {description ? (
              <Drawer.Description className={`mt-1 text-sm ${basket ? 'text-roast/70' : 'text-husk'}`}>{description}</Drawer.Description>
            ) : (
              <Drawer.Description className="sr-only">{title}</Drawer.Description>
            )}
          </div>
        </div>
        <Drawer.Close
          className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition-colors ${
            basket ? 'border-roast/25 text-roast hover:bg-roast/10' : 'border-line-strong text-sand hover:bg-sand/10'
          }`}
          aria-label="Tutup"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </Drawer.Close>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>

      {footer && (
        <div
          className={`shrink-0 border-t px-5 pt-4 lg:px-7 ${basket ? 'border-dashed border-roast/30 bg-[var(--kraft)]' : 'border-line bg-crema'}`}
          style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
        >
          {footer}
        </div>
      )}
    </>
  );

  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange} direction={direction} shouldScaleBackground={false}>
      <Drawer.Portal>
        <Drawer.Overlay
          className={`fixed inset-0 z-50 ${isDesktop ? 'bg-roast-deep/45 backdrop-blur-[1px]' : 'bg-roast-deep/70 backdrop-blur-[2px]'}`}
        />
        <Drawer.Content
          className={`fixed z-50 flex flex-col outline-none ${placement} ${basket ? 'basket' : nightFrame}`}
          style={isDesktop ? { width: `min(calc(100vw - 1.5rem), ${desktopWidth})` } : undefined}
        >
          {basket ? (
            <>
              <BasketHandle />
              <div className="basket-body flex min-h-0 flex-1 flex-col">
                <div aria-hidden="true" className="basket-rim relative z-10 shrink-0" />
                <div aria-hidden="true" className="basket-cloth z-[6] shrink-0" />
                <div className="basket-liner flex min-h-0 flex-1 flex-col">
                  {content}
                  {/* Tutup keranjang terbuka ke kiri dan kanan setiap panel dibuka */}
                  <div aria-hidden="true" className="basket-lids">
                    <div className="basket-lid basket-lid-left" />
                    <div className="basket-lid basket-lid-right" />
                  </div>
                </div>
              </div>
            </>
          ) : (
            <>
              {!isDesktop && <div aria-hidden="true" className="mx-auto mt-3 h-1.5 w-12 shrink-0 rounded-full bg-sand/25" />}
              {content}
            </>
          )}
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
