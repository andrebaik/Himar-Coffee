import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Plus, Minus, Trash2, ShoppingBag, Send, AlertCircle, ExternalLink, CreditCard, Star, Truck, CheckCircle2 } from 'lucide-react';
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
    restoreCart,
    totalQuantity,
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

  // Kosongkan keranjang tetap bisa dibatalkan beberapa detik lewat notifikasi
  const handleClearCart = () => {
    const savedItems = items;
    const savedNote = note;
    clearCart();
    toast(
      (t) => (
        <span className="flex items-center gap-3">
          Keranjang dikosongkan
          <button
            type="button"
            onClick={() => {
              restoreCart(savedItems, savedNote);
              toast.dismiss(t.id);
            }}
            className="rounded-md border-0 !bg-[#281a13] !px-3 !py-1.5 text-[0.7rem] font-bold uppercase tracking-[0.08em] !text-[#c7a17a] transition hover:!bg-black"
          >
            Batalkan
          </button>
        </span>
      ),
      { id: 'cart-cleared', duration: 6000 }
    );
  };

  const deliveryMinOrder = settings.delivery_min_order ?? 30000;
  const deliveryShortage = Math.max(0, deliveryMinOrder - effectiveTotal);
  const deliveryProgress =
    deliveryMinOrder > 0 ? Math.min(100, Math.round((effectiveTotal / deliveryMinOrder) * 100)) : 100;

  return (
    <div className="craft-ui-layer fixed inset-0 z-50 flex justify-end" role="presentation">
      <button
        type="button"
        className={`!bg-black/65 absolute inset-0 cursor-default backdrop-blur-[2px] transition-opacity duration-300 ${
          isEntered ? 'opacity-100' : 'opacity-0'
        }`}
        onClick={() => setIsOpen(false)}
        aria-label="Tutup keranjang"
      />

      <aside
        className={`relative z-10 flex h-full w-full max-w-xl flex-col bg-[#fdf8f0] text-black shadow-[0_24px_70px_rgba(0,0,0,0.3)] transition-transform duration-400 ease-[var(--ease-out-expo)] ${
          isEntered ? 'translate-x-0' : 'translate-x-full'
        }`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-title"
      >
        <header className="flex items-start justify-between border-b border-white/15 bg-black px-5 py-6 text-white md:px-8">
          <div>
            <p className="text-[0.65rem] font-bold uppercase tracking-[0.2em] text-[#c7a17a]">Pesananmu</p>
            <h2
              id="cart-title"
              className="mt-2 text-2xl md:text-3xl uppercase leading-none tracking-[0.04em] text-white"
              style={{ fontFamily: 'var(--craft-font-display)' }}
            >
              Keranjang
              {totalQuantity > 0 && ' '}
              {totalQuantity > 0 && (
                <span
                  className="ml-2 align-middle text-sm normal-case tracking-normal text-white/60"
                  style={{ fontFamily: 'var(--craft-font-body)' }}
                >
                  · {totalQuantity} item
                </span>
              )}
            </h2>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={() => setIsOpen(false)}
            className="craft-close-btn"
            aria-label="Tutup keranjang"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </header>

        {/* Info Himar Delivery di atas daftar supaya langsung terlihat tanpa digulir */}
        {items.length > 0 && (
          <div className="border-b border-black/10 bg-[#f1e8da] px-5 py-3 md:px-8" aria-live="polite">
            {settings.delivery_enabled ? (
              <>
                <div className="flex items-center justify-between gap-3 text-xs">
                  <span className="inline-flex min-w-0 items-center gap-2 font-semibold text-black">
                    <Truck className="h-4 w-4 shrink-0 text-[#6f4e2a]" aria-hidden="true" />
                    {deliveryShortage > 0
                      ? `Tambah ${formatRupiah(deliveryShortage)} lagi untuk Himar Delivery`
                      : 'Himar Delivery tersedia'}
                  </span>
                  {deliveryShortage > 0 ? (
                    <span className="shrink-0 font-bold text-[#6f4e2a]">{deliveryProgress}%</span>
                  ) : (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#4f6d52]" aria-hidden="true" />
                  )}
                </div>
                <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-black/10">
                  <div
                    className="h-full rounded-full bg-black transition-[width] duration-500 ease-[var(--ease-out-expo)]"
                    style={{ width: `${deliveryProgress}%` }}
                  />
                </div>
                <p className="mt-1.5 text-[0.7rem] leading-4 text-[#6b625b]">
                  {deliveryShortage > 0
                    ? `Minimum ${formatRupiah(deliveryMinOrder)}, menu signature dihitung 2×.`
                    : `Ongkir flat ${formatRupiah(settings.delivery_fee)}, dipilih saat checkout.`}
                </p>
              </>
            ) : (
              <div className="flex items-start gap-2 text-xs leading-5 text-black">
                <Truck className="mt-0.5 h-4 w-4 shrink-0 text-[#6f4e2a]" aria-hidden="true" />
                <p>
                  <span className="font-semibold">Himar Delivery tutup sementara.</span> Tetap bisa Ambil di Kedai
                  {settings.out_of_town_enabled
                    ? ` atau Order Luar Kota (khusus Signature, min. ${formatDozenQty(settings.out_of_town_min_qty ?? 36)}).`
                    : '.'}
                </p>
              </div>
            )}
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-5 py-6 md:px-8">
          {items.length === 0 ? (
            <div className="rounded-lg bg-[#f1e8da] px-5 py-14 text-center">
              <ShoppingBag className="mx-auto mb-4 h-8 w-8 text-[#6f4e2a]" aria-hidden="true" />
              <h3
                className="text-2xl md:text-3xl uppercase leading-none text-black"
                style={{ fontFamily: 'var(--craft-font-display)' }}
              >
                Keranjang masih kosong
              </h3>
              <p className="mx-auto mt-3 max-w-xs text-sm leading-7 text-[#444444]">
                Pilih menu dari katalog untuk mulai menyiapkan pesanan.
              </p>
            </div>
          ) : (
            <div className="space-y-8">
              <div className="divide-y divide-black/10">
                {sortedItems.map((item) => {
                  const unitPrice = item.price + (item.extra_price || 0);
                  const itemTotal = unitPrice * item.quantity;
                  const isSignature = item.category === 'Signature Coffee';

                  return (
                    <div
                      key={`${item.menu_id}-${item.variant || 'default'}`}
                      className="grid grid-cols-[4.5rem_minmax(0,1fr)_auto] gap-3 py-5 md:gap-4"
                    >
                      <ImageWithFallback
                        src={item.image_url}
                        alt=""
                        aspectRatio="h-[4.5rem] w-[4.5rem]"
                        fallbackLabel="Foto belum tersedia"
                        fallback="emblem"
                        className="h-[4.5rem] w-[4.5rem] overflow-hidden rounded-md"
                      />
                      <div className="min-w-0">
                        <h3
                          className="text-xl uppercase leading-none md:truncate text-black"
                          style={{ fontFamily: 'var(--craft-font-display)' }}
                        >
                          {item.name}
                        </h3>
                        {/* Label Signature dan varian sejajar dalam satu baris */}
                        {(isSignature || item.variant) && (
                          <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            {isSignature && (
                              <span className="inline-flex items-center gap-1 rounded bg-black px-2 py-0.5 text-[0.6rem] font-bold uppercase tracking-[0.12em] text-[#c7a17a]">
                                <Star className="h-3 w-3" aria-hidden="true" />
                                Signature 2×
                              </span>
                            )}
                            {item.variant && (
                              <span className="rounded bg-[#f1e8da] px-2 py-0.5 text-[0.6rem] font-bold uppercase tracking-[0.12em] text-[#6f4e2a]">
                                {item.variant}
                              </span>
                            )}
                          </div>
                        )}
                        {/* Rincian "2 × harga" hanya perlu bila jumlahnya lebih dari satu */}
                        {item.quantity > 1 && (
                          <p className="mt-2.5 whitespace-nowrap text-xs text-[#6b625b]">
                            {item.quantity} × {formatRupiah(unitPrice)}
                          </p>
                        )}
                        <p
                          className={`${item.quantity > 1 ? 'mt-0.5' : 'mt-2.5'} whitespace-nowrap text-sm font-bold text-black`}
                        >
                          {formatRupiah(itemTotal)}
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-1.5">
                        <div className="flex h-9 items-center overflow-hidden rounded-md bg-[#f1e8da]">
                          {/* Saat jumlahnya 1, tombol kurang berubah jadi tombol hapus */}
                          <button
                            type="button"
                            onClick={() =>
                              item.quantity === 1
                                ? removeFromCart(item.menu_id, item.variant)
                                : updateQuantity(item.menu_id, item.variant, -1)
                            }
                            className="inline-flex h-9 w-9 items-center justify-center !p-0 transition-colors duration-200 hover:!bg-[#e8dac4]"
                            aria-label={
                              item.quantity === 1 ? `Hapus ${item.name} dari keranjang` : `Kurangi jumlah ${item.name}`
                            }
                          >
                            {item.quantity === 1 ? (
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                          </button>
                          <span className="min-w-7 text-center text-sm font-bold" aria-live="polite">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.menu_id, item.variant, 1)}
                            className="inline-flex h-9 w-9 items-center justify-center !p-0 transition-colors duration-200 hover:!bg-[#e8dac4]"
                            aria-label={`Tambah jumlah ${item.name}`}
                          >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                        {isSignature && (
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.menu_id, item.variant, 12)}
                            className="rounded border-0 !bg-[#f1e8da] !px-2 py-1 text-[0.6rem] font-bold uppercase tracking-[0.08em] !text-[#281a13] transition hover:!bg-black hover:!text-white"
                          >
                            +12 (1 lusin)
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div>
                <label htmlFor="order-note" className="text-xs font-bold uppercase tracking-[0.14em] text-black">
                  Catatan pesanan
                </label>
                <textarea
                  id="order-note"
                  value={note}
                  onChange={(event) => setNote(event.target.value.slice(0, 200))}
                  placeholder="Contoh: kurangi gula atau es dipisah"
                  rows={3}
                  className="mt-3 w-full resize-none rounded-lg border-0 !bg-white p-3 text-sm leading-6 text-black ring-1 ring-black/10 placeholder:text-[#54595f]/70 transition-shadow focus:outline-none focus:ring-[#c7a17a]"
                />
                <div className="mt-2 text-right text-xs text-[#54595f]">{note.length}/200</div>
              </div>

              {popupBlockedUrl && (
                <div className="rounded-lg bg-white p-4 text-sm text-[#444444] ring-1 ring-black/10">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-black" aria-hidden="true" />
                    <p>Popup WhatsApp diblokir peramban. Buka tautan manual untuk melanjutkan.</p>
                  </div>
                  <a
                    href={popupBlockedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-md bg-[#f1e8da] px-4 text-xs font-bold uppercase tracking-[0.08em] text-black transition hover:bg-black hover:text-white"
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
          <footer className="border-t border-black/10 bg-[#f3ecde] px-5 py-5 md:px-8">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-[#444444]">Perkiraan total</p>
                <p
                  className="mt-1 text-2xl md:text-3xl leading-none text-black"
                  style={{ fontFamily: 'var(--craft-font-display)' }}
                >
                  {formatRupiah(estimatedTotal)}
                </p>
              </div>
              <p className="max-w-[12rem] text-right text-xs leading-5 text-[#444444]">
                Ongkir dan total akhir dihitung di checkout.
              </p>
            </div>
            <button
              type="button"
              onClick={handleGoToCheckout}
              className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-md border-0 !bg-black px-5 text-xs font-bold uppercase tracking-[0.16em] !text-white transition hover:!bg-[#1e1d19]"
            >
              <CreditCard className="h-4 w-4" aria-hidden="true" />
              Lanjut ke Checkout
            </button>
            <button
              type="button"
              onClick={handleWhatsappFallback}
              disabled={isLoading}
              className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md border-0 !bg-white px-5 text-xs font-bold uppercase tracking-[0.12em] !text-black transition hover:!bg-black hover:!text-white disabled:cursor-wait disabled:opacity-60"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              {isLoading ? 'Menyiapkan pesanan' : 'Pesan lewat WhatsApp'}
            </button>
            <button
              type="button"
              onClick={handleClearCart}
              className="mt-3 inline-flex min-h-11 w-full items-center justify-center text-xs font-semibold text-[#444444] transition hover:!text-black"
            >
              Kosongkan keranjang
            </button>
          </footer>
        )}
      </aside>
    </div>
  );
}
