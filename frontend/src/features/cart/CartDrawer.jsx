import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Plus, Minus, Trash2, ShoppingBag, Send, AlertCircle, ExternalLink, CreditCard, Star, Truck } from 'lucide-react';
import { useCart } from './CartContext.jsx';
import { formatDozenQty, formatRupiah } from '../../lib/format.js';
import ImageWithFallback from '../../components/ImageWithFallback.jsx';
import { usePresence } from '../../components/Motion.jsx';
import { createWhatsappOrderLink, getDeliverySettings } from '../../api/orders.js';
import { normalizeError } from '../../api/client.js';
import toast from 'react-hot-toast';

const DEFAULT_SETTINGS = {
  delivery_enabled: true,
  delivery_fee: 8000,
  delivery_min_order: 30000,
  out_of_town_enabled: true,
  out_of_town_fee: 25000,
  out_of_town_min_qty: 36,
};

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
    clearCart,
  } = useCart();
  const navigate = useNavigate();

  const [isLoading, setIsLoading] = useState(false);
  const [popupBlockedUrl, setPopupBlockedUrl] = useState(null);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const closeButtonRef = useRef(null);
  const { shouldRender, isEntered } = usePresence(isOpen, 380);

  useEffect(() => {
    if (!isOpen) return undefined;

    let active = true;
    getDeliverySettings()
      .then((data) => {
        if (active && data) setSettings((prev) => ({ ...prev, ...data }));
      })
      .catch(() => {});

    closeButtonRef.current?.focus();
    document.body.classList.add('overlay-open');
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('keydown', closeOnEscape);

    return () => {
      active = false;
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

  if (!shouldRender) return null;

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

  const deliveryMinOrder = settings.delivery_min_order ?? 30000;
  const deliveryShortage = Math.max(0, deliveryMinOrder - effectiveTotal);
  const deliveryProgress =
    deliveryMinOrder > 0 ? Math.min(100, Math.round((effectiveTotal / deliveryMinOrder) * 100)) : 100;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="presentation">
      <button
        type="button"
        className={`absolute inset-0 cursor-default bg-[#1a110c]/65 backdrop-blur-[2px] transition-opacity duration-300 ${
          isEntered ? 'opacity-100' : 'opacity-0'
        }`}
        onClick={() => setIsOpen(false)}
        aria-label="Tutup keranjang"
      />

      <aside
        className={`relative z-10 flex h-full w-full max-w-xl flex-col border-l border-[#1a110c]/20 bg-[#fbf7f0] shadow-[0_24px_70px_rgba(26,17,12,0.28)] transition-transform duration-400 ease-[var(--ease-out-expo)] ${
          isEntered ? 'translate-x-0' : 'translate-x-full'
        }`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-title"
      >
        <header className="flex items-start justify-between border-b border-[#f3ece0]/15 bg-[#1a110c] px-5 py-6 text-[#fbf7f0] md:px-8">
          <div>
            <p className="text-[0.65rem] font-bold uppercase tracking-[0.2em] text-[#e08b65]">Pesananmu</p>
            <h2 id="cart-title" className="mt-2 font-serif text-3xl font-medium leading-none text-[#fbf7f0]">
              Keranjang
            </h2>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={() => setIsOpen(false)}
            className="inline-flex min-h-11 min-w-11 items-center justify-center border border-[#f3ece0]/25 text-[#fbf7f0] transition-colors duration-300 hover:border-[#e08b65] hover:bg-[#b5451d]"
            aria-label="Tutup keranjang"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-6 md:px-8">
          {items.length === 0 ? (
            <div className="border-y border-[#d3c3ad] py-16 text-center">
              <ShoppingBag className="mx-auto mb-4 h-8 w-8 text-[#b5451d]" aria-hidden="true" />
              <h3 className="text-2xl leading-none text-[#1a110c]">Keranjang masih kosong</h3>
              <p className="mx-auto mt-3 max-w-xs text-sm leading-7 text-[#594d44]">
                Pilih menu dari katalog untuk mulai menyiapkan pesanan.
              </p>
            </div>
          ) : (
            <div className="space-y-8">
              <div className="divide-y divide-[#d3c3ad] border-y border-[#d3c3ad]">
                {sortedItems.map((item) => {
                  const unitPrice = item.price + (item.extra_price || 0);
                  const itemTotal = unitPrice * item.quantity;
                  const isSignature = item.category === 'Signature Coffee';

                  return (
                    <div
                      key={`${item.menu_id}-${item.variant || 'default'}`}
                      className="grid grid-cols-[4.5rem_1fr_auto] gap-4 py-5"
                    >
                      <ImageWithFallback
                        src={item.image_url}
                        alt=""
                        aspectRatio="h-[4.5rem] w-[4.5rem]"
                        fallbackLabel="Foto belum tersedia"
                        className="h-[4.5rem] w-[4.5rem]"
                      />
                      <div className="min-w-0">
                        <h3 className="truncate text-lg leading-none text-[#1a110c]">{item.name}</h3>
                        {isSignature && (
                          <span className="mt-2 inline-flex items-center gap-1 bg-[#b5451d] px-2 py-0.5 text-[0.6rem] font-bold uppercase tracking-[0.1em] text-[#fbf7f0]">
                            <Star className="h-3 w-3" aria-hidden="true" />
                            Signature 2×
                          </span>
                        )}
                        {item.variant && (
                          <p className="mt-2 text-xs font-semibold uppercase tracking-[0.1em] text-[#38533b]">
                            {item.variant}
                          </p>
                        )}
                        <p className="mt-3 text-sm text-[#594d44]">{formatRupiah(unitPrice)} per item</p>
                        <p className="mt-1 text-sm font-semibold text-[#b5451d]">{formatRupiah(itemTotal)}</p>
                      </div>
                      <div className="flex flex-col items-end justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.menu_id, item.variant)}
                          className="inline-flex min-h-11 min-w-11 items-center justify-center text-[#594d44] transition-colors duration-200 hover:text-[#b5451d]"
                          aria-label={`Hapus ${item.name} dari keranjang`}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <div className="flex flex-col items-end gap-1.5">
                          <div className="flex min-h-11 items-center border border-[#1a110c]">
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.menu_id, item.variant, -1)}
                              className="inline-flex min-h-11 min-w-10 items-center justify-center transition-colors duration-200 hover:bg-[#e6dac6]"
                              aria-label="Kurangi jumlah"
                            >
                              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <span className="min-w-8 text-center text-sm font-semibold" aria-live="polite">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.menu_id, item.variant, 1)}
                              className="inline-flex min-h-11 min-w-10 items-center justify-center transition-colors duration-200 hover:bg-[#e6dac6]"
                              aria-label="Tambah jumlah"
                            >
                              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                          {isSignature && (
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.menu_id, item.variant, 12)}
                              className="border border-[#38533b]/50 px-2 py-0.5 text-[0.6rem] font-bold uppercase tracking-[0.08em] text-[#38533b] transition hover:bg-[#38533b] hover:text-[#fbf7f0]"
                            >
                              +12 (1 lusin)
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div>
                <label htmlFor="order-note" className="text-xs font-bold uppercase tracking-[0.12em] text-[#1a110c]">
                  Catatan pesanan
                </label>
                <textarea
                  id="order-note"
                  value={note}
                  onChange={(event) => setNote(event.target.value.slice(0, 200))}
                  placeholder="Contoh: kurangi gula atau es dipisah"
                  rows={3}
                  className="mt-3 w-full resize-none border border-[#d3c3ad] bg-transparent p-3 text-sm leading-6 text-[#1a110c] placeholder:text-[#594d44]/70 transition-colors focus:border-[#b5451d] focus:outline-none"
                />
                <div className="mt-2 text-right text-xs text-[#594d44]">{note.length}/200</div>
              </div>

              {settings.delivery_enabled ? (
                <div className="border border-[#38533b]/30 bg-[#f2f6f2] p-4 text-sm leading-6 text-[#38533b]">
                  <div className="flex items-center justify-between gap-2 font-semibold">
                    <span className="inline-flex items-center gap-2">
                      <Truck className="h-4 w-4 shrink-0" aria-hidden="true" />
                      Info Himar Delivery
                    </span>
                    <span className="text-xs font-bold uppercase tracking-[0.08em]">{deliveryProgress}%</span>
                  </div>
                  <div className="mt-2.5 h-1.5 w-full overflow-hidden bg-[#d3c3ad]/60">
                    <div
                      className="h-full bg-[#38533b] transition-[width] duration-500 ease-[var(--ease-out-expo)]"
                      style={{ width: `${deliveryProgress}%` }}
                    />
                  </div>
                  {deliveryShortage > 0 ? (
                    <p className="mt-2.5 text-xs leading-5">
                      Minimum pesanan delivery {formatRupiah(deliveryMinOrder)}. Menu <strong>signature</strong> dihitung
                      ganda — tambah {formatRupiah(deliveryShortage)} lagi untuk bisa delivery.
                    </p>
                  ) : (
                    <p className="mt-2.5 text-xs font-semibold leading-5">
                      Syarat minimum Himar Delivery terpenuhi! Ongkir flat {formatRupiah(settings.delivery_fee)} tersedia di checkout.
                    </p>
                  )}
                </div>
              ) : (
                <div className="border border-[#b5451d]/40 bg-[#fff8f3] p-4 text-xs leading-5 text-[#873012]">
                  <p className="font-bold uppercase tracking-[0.08em]">Himar Delivery Ditutup Sementara</p>
                  <p className="mt-1 text-[#594d44]">
                    Layanan antar area Garut sedang nonaktif. Kamu tetap bisa <strong>Ambil di Kedai</strong>
                    {settings.out_of_town_enabled
                      ? ` atau pilih Order Luar Kota (khusus Signature Coffee, min. ${formatDozenQty(settings.out_of_town_min_qty ?? 36)}).`
                      : '.'}
                  </p>
                </div>
              )}

              {popupBlockedUrl && (
                <div className="border border-[#b5451d]/45 bg-[#fff8f3] p-4 text-sm text-[#594d44]">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#b5451d]" aria-hidden="true" />
                    <p>Popup WhatsApp diblokir peramban. Buka tautan manual untuk melanjutkan.</p>
                  </div>
                  <a
                    href={popupBlockedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-flex min-h-11 items-center gap-2 border border-[#1a110c] px-4 text-xs font-bold uppercase tracking-[0.08em] text-[#1a110c] transition hover:bg-[#1a110c] hover:text-[#fbf7f0]"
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
          <footer className="border-t border-[#d3c3ad] bg-[#f3ece0] px-5 py-5 md:px-8">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-[#594d44]">Perkiraan total</p>
                <p className="mt-1 font-serif text-3xl font-medium text-[#b5451d]">{formatRupiah(estimatedTotal)}</p>
              </div>
              <p className="max-w-[12rem] text-right text-xs leading-5 text-[#594d44]">
                Harga final dihitung ulang oleh server saat checkout.
              </p>
            </div>
            <button
              type="button"
              onClick={handleGoToCheckout}
              className="btn-editorial-primary mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 bg-[#b5451d] px-5 text-xs font-bold uppercase tracking-[0.14em] text-[#fbf7f0]"
            >
              <CreditCard className="h-4 w-4" aria-hidden="true" />
              Lanjut ke Checkout
            </button>
            <button
              type="button"
              onClick={handleWhatsappFallback}
              disabled={isLoading}
              className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 border border-[#25d366] px-5 text-xs font-bold uppercase tracking-[0.1em] text-[#1f9d4d] transition hover:bg-[#25d366]/10 disabled:cursor-wait disabled:opacity-60"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              {isLoading ? 'Menyiapkan pesanan' : 'Pesan via WhatsApp (fallback)'}
            </button>
            <button
              type="button"
              onClick={clearCart}
              className="mt-3 inline-flex min-h-11 w-full items-center justify-center text-xs font-semibold text-[#594d44] transition hover:text-[#b5451d]"
            >
              Kosongkan keranjang
            </button>
          </footer>
        )}
      </aside>
    </div>
  );
}
