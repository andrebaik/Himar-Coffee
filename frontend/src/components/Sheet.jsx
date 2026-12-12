import React from 'react';
import { Drawer } from 'vaul';
import { X } from 'lucide-react';
import useMediaQuery from '../lib/useMediaQuery.js';

/**
 * Sheet responsif (pola drawer 21st.dev/shadcn di atas vaul):
 * HP → muncul dari bawah, bisa ditarik turun untuk menutup.
 * Desktop → panel di kanan.
 */
export default function Sheet({ open, onOpenChange, title, description, children, footer, desktopWidth = '28rem', hideTitle = false }) {
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const direction = isDesktop ? 'right' : 'bottom';

  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange} direction={direction} shouldScaleBackground={false}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-50 bg-roast-deep/70 backdrop-blur-[2px]" />
        <Drawer.Content
          className={`fixed z-50 flex flex-col bg-crema text-foam outline-none ${
            isDesktop
              ? 'inset-y-0 right-0 h-full border-l border-line'
              : 'inset-x-0 bottom-0 max-h-[92dvh] rounded-t-[var(--radius-sheet)] border-t border-line'
          }`}
          style={isDesktop ? { width: `min(100vw, ${desktopWidth})` } : undefined}
        >
          {!isDesktop && <div aria-hidden="true" className="mx-auto mt-3 h-1.5 w-12 shrink-0 rounded-full bg-sand/25" />}

          <div className={`flex shrink-0 items-start justify-between gap-4 px-5 pb-3 pt-4 lg:px-7 lg:pt-6 ${hideTitle ? 'sr-only' : ''}`}>
            <div>
              <Drawer.Title className="headline text-2xl">{title}</Drawer.Title>
              {description ? (
                <Drawer.Description className="mt-1 text-sm text-husk">{description}</Drawer.Description>
              ) : (
                <Drawer.Description className="sr-only">{title}</Drawer.Description>
              )}
            </div>
            <Drawer.Close
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line-strong text-sand transition-colors hover:bg-sand/10"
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
