import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CreditCard,
  ExternalLink,
  Minus,
  Plus,
  Send,
  ShoppingBag,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useCart } from './CartContext.jsx';
import { formatRupiah } from '../../lib/format.js';
import ImageWithFallback from '../../components/ImageWithFallback.jsx';
import { createWhatsappOrderLink } from '../../api/orders.js';
import { normalizeError } from '../../api/client.js';
import toast from 'react-hot-toast';

const DELIVERY_MIN_ORDER = 30000;

export default function CartDrawer() {
  const {
    items,
    note,
    setNote,
    isOpen,
    setIsOpen,
    updateQuantity,
    removeFromCart,
    estimatedTotal,
    effectiveTotal,
    totalQuantity,
    clearCart,
  } = useCart();
  const navigate = useNavigate();

  const [isLoading, setIsLoading] = useState(false);
  const [popupBlockedUrl, setPopupBlockedUrl] = useState(null);
  const closeButtonRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;

    closeButtonRef.current?.focus();
    document.body.classList.add('overlay-open');
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('keydown', closeOnEscape);

    return () => {
      document.removeEventListener('keydown', closeOnEscape);
      document.body.classList.remove('overlay-open');
    };
  }, [isOpen, setIsOpen]);

  // Amandemen v2: menu signature diprioritaskan tampil di atas.
  const sortedItems = useMemo(() => {
    return [...items].sort((a, b) => {
      const aSig = a.category === 'Signature Coffee' ? 0 : 1;
      const bSig = b.category === 'Signature Coffee' ? 0 : 1;
      return aSig - bSig;
    });
  }, [items]);

  if (!isOpen) return null;

  const handleGoToCheckout = () => {
    if (items.length === 0) return;
    setIsOpen(false);
    navigate('/checkout');
  };

  const handleWhatsappFallback = async () => {
    if (items.length === 0) return;

    setIsLoading(true);
    setPopupBlockedUrl(null);

    try {
      const payload = {
        items: items.map((item) => ({
          menu_id: item.menu_id,
          quantity: item.quantity,
          variant: item.variant || undefined,
        })),
        note: note ? note.trim() : undefined,
      };

      const data = await createWhatsappOrderLink(payload);

      const newWindow = window.open(data.url, '_blank', 'noopener,noreferrer');

      if (!newWindow || newWindow.closed || typeof newWindow.closed === 'undefined') {
        setPopupBlockedUrl(data.url);
        toast('Popup WhatsApp diblokir. Gunakan tautan manual di bawah.', { icon: '!' });
      } else {
        toast.success('WhatsApp dibuka untuk melanjutkan pesanan.');
        setIsOpen(false);
      }
    } catch (err) {
      toast.error(normalizeError(err).message || 'Gagal membuat pesanan');
    } finally {
      setIsLoading(false);
    }
  };

  const deliveryShortage = Math.max(0, DELIVERY_MIN_ORDER - effectiveTotal);
  const progress = Math.min(100, Math.round((effectiveTotal / DELIVERY_MIN_ORDER) * 100));

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="presentation">
      <button
        type="button"
        className="absolute inset-0 cursor-default bg-espresso/50 backdrop-blur-sm"
        onClick={() => setIsOpen(false)}
        aria-label="Tutup keranjang"
      />

      <aside
        className="relative z-10 flex h-full w-full max-w-[30rem] flex-col overflow-hidden bg-cream shadow-lift sm:rounded-l-[2rem]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-title"
      >
        <header className="flex items-start justify-between gap-4 border-b border-line bg-surface/70 px-5 py-5 backdrop-blur md:px-7">
          <div>
            <p className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-sage">
              Pesananmu
            </p>
            <h2 id="cart-title" className="mt-1.5 flex items-center gap-2 font-display text-3xl leading-none text-espresso">
              Keranjang
              {totalQuantity > 0 && (
                <span className="rounded-full bg-cream-deep px-2.5 py-1 text-xs font-semibold text-espresso">
                  {totalQuantity}
                </span>
              )}
            </h2>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={() => setIsOpen(false)}
            className="icon-btn"
            aria-label="Tutup keranjang"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-6 md:px-7">
          {items.length === 0 ? (
            <div className="flex flex-col items-center rounded-[1.75rem] border border-dashed border-line bg-surface/60 px-6 py-16 text-center">
              <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-cream-deep">
                <ShoppingBag className="h-7 w-7 text-terracotta" aria-hidden="true" />
              </span>
              <h3 className="mt-5 font-display text-2xl text-espresso">Keranjang masih kosong</h3>
              <p className="mx-auto mt-3 max-w-xs text-sm leading-7 text-muted">
                Pilih menu dari katalog untuk mulai menyiapkan pesanan.
              </p>
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  navigate('/menu');
                }}
                className="btn btn-primary btn-sm mt-6"
              >
                Lihat menu
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="space-y-3">
                {sortedItems.map((item) => {
                  const unitPrice = item.price + (item.extra_price || 0);
                  const itemTotal = unitPrice * item.quantity;
                  const isSignature = item.category === 'Signature Coffee';

                  return (
                    <div
                      key={`${item.menu_id}-${item.variant || 'default'}`}
                      className="rounded-[1.4rem] border border-line bg-surface p-3 shadow-soft"
                    >
                      <div className="grid grid-cols-[4.25rem_1fr_auto] gap-3">
                        <div className="h-[4.25rem] w-[4.25rem] overflow-hidden rounded-xl bg-cream-deep">
                          <ImageWithFallback
                            src={item.image_url}
                            alt=""
                            aspectRatio="h-full w-full"
                            fallbackLabel=""
                            className="h-[4.25rem] w-[4.25rem]"
                          />
                        </div>

                        <div className="min-w-0">
                          <h3 className="truncate font-display text-lg leading-tight text-espresso">
                            {item.name}
                          </h3>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            {isSignature && (
                              <span className="badge badge-accent">
                                <Star className="h-3 w-3" aria-hidden="true" />
                                Signature
                              </span>
                            )}
                            {item.variant && (
                              <span className="rounded-full bg-cream-deep px-2 py-0.5 text-[0.62rem] font-medium text-espresso-soft">
                                {item.variant}
                              </span>
                            )}
                          </div>
                          <p className="mt-1.5 text-xs text-muted">{formatRupiah(unitPrice)} per item</p>
                          <p className="mt-0.5 text-sm font-semibold text-terracotta">
                            {formatRupiah(itemTotal)}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeFromCart(item.menu_id, item.variant)}
                          className="flex h-8 w-8 items-center justify-center rounded-full text-muted transition hover:bg-terracotta/10 hover:text-terracotta"
                          aria-label={`Hapus ${item.name} dari keranjang`}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>

                      <div className="mt-3 flex items-center justify-between border-t border-line/70 pt-2.5">
                        <span className="text-[0.65rem] uppercase tracking-[0.1em] text-muted">
                          Jumlah
                        </span>
                        <div className="flex items-center rounded-full border border-line bg-cream/60 p-0.5">
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.menu_id, item.variant, -1)}
                            className="flex h-8 w-8 items-center justify-center rounded-full transition hover:bg-surface"
                            aria-label="Kurangi jumlah"
                          >
                            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <span className="min-w-8 text-center text-sm font-semibold tabular-nums" aria-live="polite">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.menu_id, item.variant, 1)}
                            className="flex h-8 w-8 items-center justify-center rounded-full transition hover:bg-surface"
                            aria-label="Tambah jumlah"
                          >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div>
                <label htmlFor="order-note" className="field-label">
                  Catatan pesanan
                </label>
                <textarea
                  id="order-note"
                  value={note}
                  onChange={(event) => setNote(event.target.value.slice(0, 200))}
                  placeholder="Contoh: kurangi gula atau es dipisah"
                  rows={3}
                  className="input rounded-2xl"
                />
                <div className="mt-1.5 text-right text-[0.68rem] text-muted">{note.length}/200</div>
              </div>

              <div className="rounded-[1.4rem] border border-sage/20 bg-sage/[0.07] p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs font-semibold text-sage-dark">Himar Delivery</p>
                  <p className="text-[0.65rem] text-muted">
                    {formatRupiah(effectiveTotal)} / {formatRupiah(DELIVERY_MIN_ORDER)}
                  </p>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-sage/15">
                  <div
                    className="h-full rounded-full bg-sage transition-all duration-500"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <p className="mt-2 text-[0.7rem] leading-5 text-muted">
                  {deliveryShortage > 0 ? (
                    <>
                      Tambah <strong className="text-espresso">{formatRupiah(deliveryShortage)}</strong> lagi
                      untuk minimum delivery. Menu signature dihitung ganda.
                    </>
                  ) : (
                    'Kamu sudah memenuhi minimum Himar Delivery. Menu signature dihitung ganda.'
                  )}
                </p>
              </div>

              {popupBlockedUrl && (
                <div className="rounded-[1.4rem] border border-terracotta/30 bg-terracotta/5 p-4 text-sm text-espresso-soft">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-terracotta" aria-hidden="true" />
                    <p>Popup WhatsApp diblokir peramban. Buka tautan manual untuk melanjutkan.</p>
                  </div>
                  <a
                    href={popupBlockedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-outline btn-sm mt-4"
                  >
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                    Buka WhatsApp
                  </a>
                </div>
              )}
            </div>
          )}
        </div>

        {items.length > 0 && (
          <footer className="border-t border-line bg-surface/80 px-5 py-5 backdrop-blur md:px-7">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-[0.65rem] uppercase tracking-[0.12em] text-muted">
                  Perkiraan total
                </p>
                <p className="mt-1 font-display text-3xl text-terracotta">
                  {formatRupiah(estimatedTotal)}
                </p>
              </div>
              <p className="max-w-[11rem] text-right text-[0.65rem] leading-4 text-muted">
                Harga final dihitung ulang oleh server saat checkout.
              </p>
            </div>

            <button
              type="button"
              onClick={handleGoToCheckout}
              className="btn btn-primary mt-4 w-full"
            >
              <CreditCard className="h-4 w-4" aria-hidden="true" />
              Lanjut ke Checkout
            </button>
            <button
              type="button"
              onClick={handleWhatsappFallback}
              disabled={isLoading}
              className="btn btn-whatsapp mt-2 w-full"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              {isLoading ? 'Menyiapkan pesanan…' : 'Pesan via WhatsApp (fallback)'}
            </button>
            <button
              type="button"
              onClick={clearCart}
              className="mt-2 w-full rounded-full py-2 text-xs font-medium text-muted transition hover:text-terracotta"
            >
              Kosongkan keranjang
            </button>
          </footer>
        )}
      </aside>
    </div>
  );
}
