import React from 'react';
import { Drawer } from 'vaul';
import { X } from 'lucide-react';
import useMediaQuery from '../lib/useMediaQuery.js';

/**
 * Sheet responsif (pola drawer 21st.dev/shadcn di atas vaul):
 * HP → muncul dari bawah, bisa ditarik turun untuk menutup.
 * Desktop → panel melayang di kanan.
 * hero: foto opsional di kepala panel ({ src, className }), memudar ke warna panel supaya judul tetap terbaca.
 * className mengatur tinggi foto, misalnya 'h-36 lg:h-44'.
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
  hero,
}) {
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const direction = isDesktop ? 'right' : 'bottom';

  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange} direction={direction} shouldScaleBackground={false}>
      <Drawer.Portal>
        <Drawer.Overlay
          className={`fixed inset-0 z-50 ${isDesktop ? 'bg-roast-deep/45 backdrop-blur-[1px]' : 'bg-roast-deep/70 backdrop-blur-[2px]'}`}
        />
        <Drawer.Content
          className={`fixed z-50 flex flex-col bg-crema text-foam outline-none ${
            isDesktop
              ? // Desktop: panel melayang dengan jarak dari tepi layar supaya terbaca sebagai lapisan di atas halaman.
                'bottom-3 right-3 top-3 overflow-hidden rounded-[var(--radius-sheet)] border border-line-strong shadow-[0_32px_80px_-16px_rgba(24,15,10,0.95),0_0_0_1px_rgba(24,15,10,0.6)]'
              : 'inset-x-0 bottom-0 max-h-[92dvh] overflow-hidden rounded-t-[var(--radius-sheet)] border-t border-line'
          }`}
          style={isDesktop ? { width: `min(calc(100vw - 1.5rem), ${desktopWidth})` } : undefined}
        >
          {hero ? (
            // Foto dekoratif; pegangan tarik di HP menempel di atasnya.
            <div aria-hidden="true" className={`relative shrink-0 overflow-hidden transition-[height] duration-500 ${hero.className || 'h-40'}`}>
              <img src={hero.src} alt="" className="h-full w-full object-cover" style={{ objectPosition: hero.position || '50% 50%' }} />
              <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-b from-transparent to-crema" />
              {!isDesktop && <div className="absolute left-1/2 top-3 h-1.5 w-12 -translate-x-1/2 rounded-full bg-foam/60" />}
            </div>
          ) : (
            !isDesktop && <div aria-hidden="true" className="mx-auto mt-3 h-1.5 w-12 shrink-0 rounded-full bg-sand/25" />
          )}

          <div
            className={`flex shrink-0 items-start justify-between gap-4 px-5 pb-3 lg:px-7 ${hero ? 'relative -mt-10' : 'pt-4 lg:pt-6'} ${hideTitle ? 'sr-only' : ''}`}
          >
            <div>
              <Drawer.Title className="headline text-2xl">{title}</Drawer.Title>
              {description ? (
                <Drawer.Description className="mt-1 text-sm text-husk">{description}</Drawer.Description>
              ) : (
                <Drawer.Description className="sr-only">{title}</Drawer.Description>
              )}
            </div>
            <Drawer.Close
              className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line-strong text-sand transition-colors hover:bg-sand/10 ${
                hero ? 'bg-roast/70 backdrop-blur-sm' : ''
              }`}
              aria-label="Tutup"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </Drawer.Close>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>

          {footer && (
            <div
              className="shrink-0 border-t border-line bg-crema px-5 pt-4 lg:px-7"
              style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
            >
              {footer}
            </div>
          )}
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
