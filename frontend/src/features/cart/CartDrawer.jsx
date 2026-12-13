import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ExternalLink, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useCart } from './CartContext.jsx';
import { formatDozenQty, formatRupiah } from '../../lib/format.js';
import ImageWithFallback from '../../components/ImageWithFallback.jsx';
import QuantityStepper from '../../components/QuantityStepper.jsx';
import Sheet from '../../components/Sheet.jsx';
import CountUp from '../../components/fx/CountUp.jsx';
import { useTableSession } from '../table/TableSessionContext.jsx';
import { createWhatsappOrderLink, getDeliverySettings } from '../../api/orders.js';
import { normalizeError } from '../../api/client.js';

const DEFAULT_SETTINGS = {
  delivery_enabled: true,
  delivery_fee: 8000,
  delivery_min_order: 30000,
  out_of_town_enabled: true,
  out_of_town_fee: 25000,
  out_of_town_min_qty: 36,
};

export default function CartDrawer() {
  const { items, note, setNote, isOpen, setIsOpen, updateQuantity, removeFromCart, estimatedTotal, effectiveTotal, totalQuantity, clearCart } =
    useCart();
  const navigate = useNavigate();
  const { table } = useTableSession();
  const [isLoading, setIsLoading] = useState(false);
  const [popupBlockedUrl, setPopupBlockedUrl] = useState(null);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);

  useEffect(() => {
    if (!isOpen) return undefined;
    let active = true;
    getDeliverySettings()
      .then((data) => active && data && setSettings((prev) => ({ ...prev, ...data })))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isOpen]);

  // Menu signature diprioritaskan tampil di atas.
  const sortedItems = useMemo(
    () =>
      [...items].sort(
        (a, b) => (a.category === 'Signature Coffee' ? 0 : 1) - (b.category === 'Signature Coffee' ? 0 : 1)
      ),
    [items]
  );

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
      const data = await createWhatsappOrderLink({
        items: items.map((item) => ({ menu_id: item.menu_id, quantity: item.quantity, variant: item.variant || undefined })),
        note: note ? note.trim() : undefined,
      });
      const newWindow = window.open(data.url, '_blank', 'noopener,noreferrer');
      if (!newWindow || newWindow.closed || typeof newWindow.closed === 'undefined') {
        setPopupBlockedUrl(data.url);
        toast('Popup WhatsApp diblokir. Pakai tautan di keranjang.', { icon: '!' });
      } else {
        toast.success('WhatsApp dibuka untuk melanjutkan pesanan.');
        setIsOpen(false);
      }
    } catch (err) {
      toast.error(normalizeError(err).message || 'Pesanan WhatsApp belum bisa dibuat. Coba lagi.');
    } finally {
      setIsLoading(false);
    }
  };

  const minOrder = settings.delivery_min_order ?? 30000;
  const shortage = Math.max(0, minOrder - effectiveTotal);
  const progress = minOrder > 0 ? Math.min(100, Math.round((effectiveTotal / minOrder) * 100)) : 100;
  const isEmpty = items.length === 0;

  return (
    <Sheet
      open={isOpen}
      onOpenChange={setIsOpen}
      title="Keranjang"
      tone="basket"
      description={isEmpty ? undefined : `${totalQuantity} item`}
      footer={
        isEmpty ? null : (
          <div>
            <div className="flex items-baseline justify-between gap-4">
              <span className="text-roast/70">Perkiraan total</span>
              <span className="headline text-2xl tabular-nums text-roast">
                <CountUp value={estimatedTotal} format={formatRupiah} />
              </span>
            </div>
            <p className="mt-1 text-xs text-roast/65">Total final dihitung ulang saat checkout.</p>
            <button type="button" onClick={handleGoToCheckout} className="btn-roast mt-4 min-h-14 w-full text-base">
              Lanjut ke checkout
            </button>
            <div className="mt-2 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleWhatsappFallback}
                disabled={isLoading}
                className="inline-flex min-h-11 items-center text-sm font-medium text-roast underline decoration-roast/35 underline-offset-4 hover:decoration-roast disabled:opacity-60"
              >
                {isLoading ? 'Menyiapkan WhatsApp…' : 'Pesan lewat WhatsApp'}
              </button>
              <button type="button" onClick={clearCart} className="inline-flex min-h-11 items-center text-sm text-roast/65 hover:text-roast">
                Kosongkan
              </button>
            </div>
          </div>
        )
      }
    >
      <div className={`px-5 pb-6 lg:px-7 ${isEmpty ? 'lg:flex lg:min-h-full lg:items-center lg:justify-center' : ''}`}>
        {isEmpty ? (
          <div className="py-16 text-center lg:pb-24">
            <p className="headline text-2xl text-roast">Keranjang masih kosong</p>
            <p className="mx-auto mt-3 max-w-xs text-roast/70">Pilih menu dulu, nanti pesananmu muncul di sini.</p>
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                navigate('/menu');
              }}
              className="btn-roast mt-6"
            >
              Lihat menu
            </button>
          </div>
        ) : (
          <div className="grid gap-6">
            <ul className="divide-y divide-dashed divide-roast/25">
              {sortedItems.map((item) => {
                const unit = item.price + (item.extra_price || 0);
                const isSignature = item.category === 'Signature Coffee';
                return (
                  <li key={`${item.menu_id}-${item.variant || 'default'}`} className="grid grid-cols-[4.5rem_1fr] gap-4 py-4">
                    <ImageWithFallback tone="night" src={item.image_url} alt="" aspectRatio="aspect-square" rounded="rounded-2xl" fallbackLabel="" />
                    <div className="min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-roast">{item.name}</p>
                          <p className="mt-0.5 text-sm text-roast/70">
                            {[item.variant, isSignature ? 'Signature, dihitung 2×' : null].filter(Boolean).join(', ') || formatRupiah(unit)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.menu_id, item.variant)}
                          className="-mr-2 -mt-2 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-roast/60 hover:text-roast"
                          aria-label={`Hapus ${item.name}`}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <QuantityStepper
                            size="sm"
                            tone="paper"
                            value={item.quantity}
                            min={0}
                            label={`jumlah ${item.name}`}
                            onDecrement={() => updateQuantity(item.menu_id, item.variant, -1)}
                            onIncrement={() => updateQuantity(item.menu_id, item.variant, 1)}
                          />
                          {isSignature && (
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.menu_id, item.variant, 12)}
                              className="min-h-9 rounded-full border border-roast/25 px-3 text-xs font-medium text-roast hover:border-roast"
                            >
                              +1 lusin
                            </button>
                          )}
                        </div>
                        <span className="font-semibold tabular-nums text-roast">{formatRupiah(unit * item.quantity)}</span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            {table ? (
              <div className="rounded-[var(--radius-card)] border border-dashed border-roast/30 bg-[var(--kraft-fold)]/45 p-4 text-sm leading-6 text-roast/75">
                <p className="font-semibold text-roast">Makan di tempat, Meja {table.number}</p>
                <p className="mt-1">Bayar dari HP, pesanan diantar ke mejamu.</p>
              </div>
            ) : settings.delivery_enabled ? (
              <div className="rounded-[var(--radius-card)] border border-dashed border-roast/30 bg-[var(--kraft-fold)]/45 p-4">
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="font-semibold text-roast">Himar Delivery</span>
                  <span className={shortage > 0 ? 'text-roast/70' : 'font-semibold text-roast'}>{shortage > 0 ? `${progress}%` : 'Siap diantar'}</span>
                </div>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-roast/15" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} aria-label="Progres minimum delivery">
                  <div
                    className={`h-full rounded-full transition-[width] duration-500 ease-[var(--ease-out-expo)] ${shortage > 0 ? 'bg-roast/60' : 'bg-roast'}`}
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <p className="mt-3 text-sm leading-6 text-roast/75">
                  {shortage > 0
                    ? `Tambah ${formatRupiah(shortage)} lagi untuk delivery (minimum ${formatRupiah(minOrder)}, Signature dihitung 2×).`
                    : `Minimum terpenuhi. Ongkir ${formatRupiah(settings.delivery_fee)} dipilih di checkout.`}
                </p>
              </div>
            ) : (
              <div className="rounded-[var(--radius-card)] border border-dashed border-roast/30 bg-[var(--kraft-fold)]/45 p-4 text-sm leading-6 text-roast/75">
                <p className="font-semibold text-roast">Himar Delivery sedang tutup</p>
                <p className="mt-1">
                  Kamu tetap bisa ambil di kedai
                  {settings.out_of_town_enabled
                    ? `, atau order luar kota khusus Signature Coffee minimal ${formatDozenQty(settings.out_of_town_min_qty ?? 36)}.`
                    : '.'}
                </p>
              </div>
            )}

            <div>
              <label htmlFor="order-note" className="font-semibold text-roast">Catatan</label>
              <textarea
                id="order-note"
                value={note}
                onChange={(e) => setNote(e.target.value.slice(0, 200))}
                placeholder="Misalnya kurangi gula atau es dipisah"
                rows={2}
                className="mt-2 w-full resize-none rounded-2xl border border-roast/25 bg-[#f6e8d4] p-3 text-roast placeholder:text-roast/45 focus:border-roast focus:outline-none"
              />
              <p className="mt-1 text-right text-xs text-roast/60">{note.length}/200</p>
            </div>

            {popupBlockedUrl && (
              <div className="rounded-[var(--radius-card)] border border-dashed border-roast/30 p-4 text-sm text-roast/75">
                <p>Browser memblokir popup WhatsApp. Buka lewat tautan ini:</p>
                <a href={popupBlockedUrl} target="_blank" rel="noopener noreferrer" className="btn-roast mt-3 min-h-11">
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  Buka WhatsApp
                </a>
              </div>
            )}
          </div>
        )}
      </div>
    </Sheet>
  );
}
