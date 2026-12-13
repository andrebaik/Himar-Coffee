import React from 'react';
import { Drawer } from 'vaul';
import { X } from 'lucide-react';
import useMediaQuery from '../lib/useMediaQuery.js';
import HimarEmblem from './fx/HimarEmblem.jsx';

/**
 * Sheet responsif (pola drawer 21st.dev/shadcn di atas vaul):
 * HP → muncul dari bawah, bisa ditarik turun untuk menutup.
 * Desktop → panel melayang di kanan.
 * tone="paper" → bergaya kantong kertas Himar (dipakai keranjang): kertas sand, lipatan bergerigi di atas,
 * cap logo domba di sebelah judul, dan garis putus-putus di atas footer.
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
  const paper = tone === 'paper';

  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange} direction={direction} shouldScaleBackground={false}>
      <Drawer.Portal>
        <Drawer.Overlay
          className={`fixed inset-0 z-50 ${isDesktop ? 'bg-roast-deep/45 backdrop-blur-[1px]' : 'bg-roast-deep/70 backdrop-blur-[2px]'}`}
        />
        <Drawer.Content
          className={`fixed z-50 flex flex-col outline-none ${paper ? 'bag-paper' : 'bg-crema text-foam'} ${
            isDesktop
              ? // Desktop: panel melayang dengan jarak dari tepi layar supaya terbaca sebagai lapisan di atas halaman.
                `bottom-3 right-3 top-3 overflow-hidden rounded-[var(--radius-sheet)] border ${paper ? 'border-roast/30' : 'border-line-strong'} shadow-[0_32px_80px_-16px_rgba(24,15,10,0.95),0_0_0_1px_rgba(24,15,10,0.6)]`
              : `inset-x-0 bottom-0 max-h-[92dvh] overflow-hidden rounded-t-[var(--radius-sheet)] ${paper ? '' : 'border-t border-line'}`
          }`}
          style={isDesktop ? { width: `min(calc(100vw - 1.5rem), ${desktopWidth})` } : undefined}
        >
          {paper ? (
            // Lipatan atas kantong; di HP pegangan tarik ada di atas lipatan.
            <div aria-hidden="true" className="bag-lip flex h-9 items-start justify-center lg:h-7">
              {!isDesktop && <div className="mt-3 h-1.5 w-12 rounded-full bg-roast/25" />}
            </div>
          ) : (
            !isDesktop && <div aria-hidden="true" className="mx-auto mt-3 h-1.5 w-12 shrink-0 rounded-full bg-sand/25" />
          )}

          <div
            className={`flex shrink-0 items-start justify-between gap-4 px-5 pb-3 lg:px-7 ${paper ? 'pt-6 lg:pt-7' : 'pt-4 lg:pt-6'} ${hideTitle ? 'sr-only' : ''}`}
          >
            <div className="flex items-center gap-3">
              {paper && (
                <span aria-hidden="true" className="bag-stamp inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-roast/70 text-roast/80">
                  <HimarEmblem className="h-6 w-auto" title="" />
                </span>
              )}
              <div>
                <Drawer.Title className={`headline text-2xl ${paper ? 'text-roast' : ''}`}>{title}</Drawer.Title>
                {description ? (
                  <Drawer.Description className={`mt-1 text-sm ${paper ? 'text-roast/70' : 'text-husk'}`}>{description}</Drawer.Description>
                ) : (
                  <Drawer.Description className="sr-only">{title}</Drawer.Description>
                )}
              </div>
            </div>
            <Drawer.Close
              className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition-colors ${
                paper ? 'border-roast/25 text-roast hover:bg-roast/10' : 'border-line-strong text-sand hover:bg-sand/10'
              }`}
              aria-label="Tutup"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </Drawer.Close>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>

          {footer && (
            <div
              className={`shrink-0 border-t px-5 pt-4 lg:px-7 ${paper ? 'border-dashed border-roast/30 bg-[var(--kraft)]' : 'border-line bg-crema'}`}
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
