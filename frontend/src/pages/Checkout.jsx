import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CreditCard,
  MapPin,
  Navigation,
  ShieldCheck,
  ShoppingBag,
  Star,
  Store,
  Truck,
} from 'lucide-react';
import { useCart } from '../features/cart/CartContext.jsx';
import { createOrder } from '../api/orders.js';
import { normalizeError } from '../api/client.js';
import { formatRupiah } from '../lib/format.js';
import ImageWithFallback from '../components/ImageWithFallback.jsx';
import toast from 'react-hot-toast';

const DELIVERY_FEE = 8000;
const DELIVERY_MIN_ORDER = 30000;
const SNAP_SANDBOX_URL = 'https://app.sandbox.midtrans.com/snap/snap.js';
const SNAP_PRODUCTION_URL = 'https://app.midtrans.com/snap/snap.js';

const loadSnapScript = (clientKey) => {
  return new Promise((resolve, reject) => {
    if (window.snap) {
      resolve(window.snap);
      return;
    }

    const isSandbox = !clientKey || clientKey.startsWith('SB-Mid-client');
    const script = document.createElement('script');
    script.src = isSandbox ? SNAP_SANDBOX_URL : SNAP_PRODUCTION_URL;
    script.dataset.clientKey = clientKey || '';
    script.onload = () => resolve(window.snap);
    script.onerror = () => reject(new Error('Gagal memuat skrip pembayaran Midtrans'));
    document.body.appendChild(script);
  });
};

export default function Checkout() {
  const { items, note, estimatedTotal, effectiveTotal, clearCart } = useCart();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    customer_name: '',
    customer_phone: '',
    fulfillment_type: 'pickup',
    delivery_address: '',
    delivery_map_url: '',
  });
  const [geoStatus, setGeoStatus] = useState('idle'); // idle | loading | error
  const [fieldErrors, setFieldErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [snapError, setSnapError] = useState(null);

  const sortedItems = useMemo(() => {
    return [...items].sort((a, b) => {
      const aSig = a.category === 'Signature Coffee' ? 0 : 1;
      const bSig = b.category === 'Signature Coffee' ? 0 : 1;
      return aSig - bSig;
    });
  }, [items]);

  const isDelivery = form.fulfillment_type === 'delivery';
  const deliveryFee = isDelivery ? DELIVERY_FEE : 0;
  const grandTotal = estimatedTotal + deliveryFee;
  const deliveryShortage = isDelivery ? Math.max(0, DELIVERY_MIN_ORDER - effectiveTotal) : 0;
  const progress = Math.min(100, Math.round((effectiveTotal / DELIVERY_MIN_ORDER) * 100));

  useEffect(() => {
    document.title = 'Checkout — Himar Coffee Garut';
  }, []);

  const setField = (name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  // Ambil titik lokasi dari GPS perangkat, simpan sebagai link Google Maps.
  const handleSetMaps = () => {
    if (!navigator.geolocation) {
      setGeoStatus('error');
      return;
    }
    setGeoStatus('loading');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        const url = `https://www.google.com/maps?q=${latitude.toFixed(6)},${longitude.toFixed(6)}`;
        setField('delivery_map_url', url);
        setGeoStatus('idle');
      },
      () => setGeoStatus('error'),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const validateForm = () => {
    const errors = {};

    if (!form.customer_name.trim() || form.customer_name.trim().length < 2) {
      errors.customer_name = 'Nama minimal 2 karakter';
    }

    const digits = form.customer_phone.replace(/\D/g, '');
    if (digits.length < 9 || digits.length > 16 || !/^(0|62|8)\d+$/.test(digits)) {
      errors.customer_phone = 'Nomor HP tidak valid (contoh: 081234567890)';
    }

    if (isDelivery && !form.delivery_address.trim()) {
      errors.delivery_address = 'Alamat pengiriman wajib diisi untuk Himar Delivery';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handlePay = async () => {
    if (items.length === 0 || isSubmitting) return;
    if (!validateForm()) return;

    setIsSubmitting(true);
    setSnapError(null);

    try {
      const order = await createOrder({
        items: items.map((item) => ({
          menu_id: item.menu_id,
          quantity: item.quantity,
          variant: item.variant || undefined,
        })),
        note: note ? note.trim() : undefined,
        customer_name: form.customer_name.trim(),
        customer_phone: form.customer_phone.trim(),
        fulfillment_type: form.fulfillment_type,
        delivery_address: isDelivery ? form.delivery_address.trim() : undefined,
        delivery_map_url: isDelivery && form.delivery_map_url.trim() ? form.delivery_map_url.trim() : undefined,
      });

      try {
        const snap = await loadSnapScript(import.meta.env.VITE_MIDTRANS_CLIENT_KEY);
        window.snap.pay(order.snap_token, {
          onSuccess: () => {
            clearCart();
            navigate(`/order/${order.order_code}`);
          },
          onPending: () => {
            clearCart();
            navigate(`/order/${order.order_code}`);
          },
          onError: () => {
            setIsSubmitting(false);
            setSnapError('Pembayaran gagal diproses. Coba lagi atau hubungi barista via WhatsApp.');
          },
          onClose: () => {
            setIsSubmitting(false);
            toast('Popup pembayaran ditutup. Pesananmu masih menunggu pembayaran.', { icon: '!' });
          },
        });
      } catch {
        // snap.js gagal dimuat → fallback redirect ke halaman pembayaran Midtrans.
        window.location.href = order.redirect_url;
      }
    } catch (err) {
      setIsSubmitting(false);
      const normalized = normalizeError(err);
      if (normalized.details && Array.isArray(normalized.details)) {
        const mapped = {};
        normalized.details.forEach((d) => {
          if (d.field) mapped[d.field] = d.message;
        });
        setFieldErrors(mapped);
      }
      toast.error(normalized.message || 'Gagal membuat pesanan');
    }
  };

  if (items.length === 0) {
    return (
      <div className="site-container flex flex-col items-center py-24 text-center">
        <span className="flex h-20 w-20 items-center justify-center rounded-3xl bg-cream-deep">
          <ShoppingBag className="h-9 w-9 text-terracotta" aria-hidden="true" />
        </span>
        <h1 className="mt-6 font-display text-4xl text-espresso">Tidak ada yang bisa di-checkout</h1>
        <p className="mx-auto mt-4 max-w-md text-sm leading-7 text-muted">
          Keranjangmu masih kosong. Pilih menu favoritmu dulu, termasuk menu signature
          yang dihitung ganda untuk Himar Delivery.
        </p>
        <button type="button" onClick={() => navigate('/menu')} className="btn btn-primary mt-8">
          Lihat menu
        </button>
      </div>
    );
  }

  return (
    <div className="site-container py-10 md:py-16">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="link-arrow mb-6 text-muted hover:text-espresso"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Kembali
      </button>

      <div className="max-w-2xl">
        <span className="eyebrow">Checkout</span>
        <h1 className="display-title text-balance mt-5 text-[clamp(2.4rem,5vw,4rem)]">
          Selesaikan pesananmu.
        </h1>
        <p className="mt-4 text-sm leading-7 text-muted">
          Isi data pemesan, pilih cara menerima pesanan, lalu bayar dengan aman lewat
          Midtrans.
        </p>
      </div>

      <div className="mt-9 grid gap-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-start">
        <div className="space-y-6">
          <section className="card p-6 md:p-8" aria-label="Data pemesan">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-terracotta/10 text-terracotta">
                <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-sage">
                  Langkah 1
                </p>
                <h2 className="font-display text-2xl text-espresso">Data pemesan</h2>
              </div>
            </div>

            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="customer_name" className="field-label">
                  Nama lengkap
                </label>
                <input
                  id="customer_name"
                  type="text"
                  value={form.customer_name}
                  onChange={(e) => setField('customer_name', e.target.value)}
                  placeholder="Contoh: Budi Santoso"
                  maxLength={60}
                  className={`input ${fieldErrors.customer_name ? 'input-error' : ''}`}
                />
                {fieldErrors.customer_name && (
                  <p className="field-error">{fieldErrors.customer_name}</p>
                )}
              </div>

              <div>
                <label htmlFor="customer_phone" className="field-label">
                  Nomor HP (WhatsApp)
                </label>
                <input
                  id="customer_phone"
                  type="tel"
                  inputMode="tel"
                  value={form.customer_phone}
                  onChange={(e) => setField('customer_phone', e.target.value)}
                  placeholder="081234567890"
                  maxLength={18}
                  className={`input ${fieldErrors.customer_phone ? 'input-error' : ''}`}
                />
                {fieldErrors.customer_phone && (
                  <p className="field-error">{fieldErrors.customer_phone}</p>
                )}
              </div>
            </div>
          </section>

          <section className="card p-6 md:p-8" aria-label="Metode pesanan">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sage/15 text-sage">
                <Truck className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-sage">
                  Langkah 2
                </p>
                <h2 className="font-display text-2xl text-espresso">Metode pesanan</h2>
              </div>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setField('fulfillment_type', 'pickup')}
                aria-pressed={!isDelivery}
                className={`relative flex min-h-28 items-start gap-3 rounded-[1.4rem] border p-4 text-left transition ${
                  !isDelivery
                    ? 'border-terracotta bg-terracotta/5 shadow-soft'
                    : 'border-line bg-cream/40 hover:border-espresso/20'
                }`}
              >
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                    !isDelivery ? 'bg-terracotta text-white' : 'bg-surface text-muted'
                  }`}
                >
                  <Store className="h-5 w-5" aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-sm font-semibold text-espresso">Ambil di Kedai</span>
                  <span className="mt-1 block text-xs leading-5 text-muted">
                    Tanpa ongkir dan tanpa minimum order. Ambil di Tarogong Kidul.
                  </span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => setField('fulfillment_type', 'delivery')}
                aria-pressed={isDelivery}
                className={`relative flex min-h-28 items-start gap-3 rounded-[1.4rem] border p-4 text-left transition ${
                  isDelivery
                    ? 'border-terracotta bg-terracotta/5 shadow-soft'
                    : 'border-line bg-cream/40 hover:border-espresso/20'
                }`}
              >
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                    isDelivery ? 'bg-terracotta text-white' : 'bg-surface text-muted'
                  }`}
                >
                  <Truck className="h-5 w-5" aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-sm font-semibold text-espresso">Himar Delivery</span>
                  <span className="mt-1 block text-xs leading-5 text-muted">
                    Ongkir {formatRupiah(DELIVERY_FEE)} · minimum {formatRupiah(DELIVERY_MIN_ORDER)}.
                  </span>
                </span>
              </button>
            </div>

            {isDelivery && (
              <div className="mt-5 space-y-4">
                <div>
                  <label htmlFor="delivery_address" className="field-label">
                    <MapPin className="mr-1 inline h-4 w-4 text-terracotta" aria-hidden="true" />
                    Alamat pengiriman
                  </label>
                  <textarea
                    id="delivery_address"
                    value={form.delivery_address}
                    onChange={(e) => setField('delivery_address', e.target.value)}
                    placeholder="Nama jalan, nomor rumah, patokan, kelurahan/kecamatan (area Garut)"
                    rows={3}
                    maxLength={250}
                    className={`input ${fieldErrors.delivery_address ? 'input-error' : ''}`}
                  />
                  <div className="mt-1 flex justify-between text-xs">
                    {fieldErrors.delivery_address ? (
                      <span className="field-error">{fieldErrors.delivery_address}</span>
                    ) : (
                      <span />
                    )}
                    <span className="text-muted">{form.delivery_address.length}/250</span>
                  </div>
                </div>

                <div className="rounded-[1.4rem] border border-dashed border-line bg-cream/50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.1em] text-espresso">
                    Titik lokasi (Google Maps)
                  </p>
                  <p className="mt-1 text-xs leading-5 text-muted">
                    Bantu kurir menemukan titik tepatnya. Opsional, tapi sangat membantu.
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={handleSetMaps}
                      disabled={geoStatus === 'loading'}
                      className="btn btn-dark btn-sm"
                    >
                      <Navigation className="h-4 w-4" aria-hidden="true" />
                      {geoStatus === 'loading' ? 'Mencari lokasi…' : 'Set di Google Maps'}
                    </button>
                    {form.delivery_map_url && (
                      <a
                        href={form.delivery_map_url}
                        target="_blank"
                        rel="noreferrer"
                        className="link-arrow text-terracotta"
                      >
                        Lihat titik
                        <MapPin className="h-4 w-4" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                  {geoStatus === 'error' && (
                    <p className="field-error">
                      Gagal mengambil lokasi GPS. Izinkan akses lokasi, atau tempel link
                      Google Maps manual di bawah.
                    </p>
                  )}
                  <input
                    type="url"
                    value={form.delivery_map_url}
                    onChange={(e) => {
                      setGeoStatus('idle');
                      setField('delivery_map_url', e.target.value);
                    }}
                    placeholder="atau tempel link Google Maps di sini"
                    maxLength={500}
                    className="input mt-3 rounded-xl text-xs"
                  />
                  {fieldErrors.delivery_map_url && (
                    <p className="field-error">{fieldErrors.delivery_map_url}</p>
                  )}
                </div>
              </div>
            )}
          </section>
        </div>

        <section
          aria-label="Ringkasan pesanan"
          className="card overflow-hidden lg:sticky lg:top-24"
        >
          <div className="border-b border-line bg-cream/60 px-6 py-5">
            <p className="text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-sage">
              Langkah 3
            </p>
            <h2 className="mt-1 font-display text-2xl text-espresso">Ringkasan pesanan</h2>
          </div>

          <div className="max-h-[19rem] overflow-y-auto px-6 py-4">
            <div className="divide-y divide-line/70">
              {sortedItems.map((item) => {
                const unitPrice = item.price + (item.extra_price || 0);
                const isSignature = item.category === 'Signature Coffee';
                return (
                  <div
                    key={`${item.menu_id}-${item.variant || 'default'}`}
                    className="flex items-start gap-3 py-3 first:pt-0"
                  >
                    <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-cream-deep">
                      <ImageWithFallback
                        src={item.image_url}
                        alt=""
                        aspectRatio="h-full w-full"
                        fallbackLabel=""
                        className="h-12 w-12"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="truncate text-sm font-semibold text-espresso">{item.name}</p>
                        {isSignature && (
                          <span className="badge badge-accent">
                            <Star className="h-2.5 w-2.5" aria-hidden="true" />
                            Signature
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-muted">
                        {item.variant ? `${item.variant} · ` : ''}x{item.quantity}
                      </p>
                    </div>
                    <p className="shrink-0 text-sm font-semibold text-terracotta">
                      {formatRupiah(unitPrice * item.quantity)}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="border-t border-line px-6 py-5">
            <dl className="space-y-2.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted">Subtotal</dt>
                <dd className="font-semibold text-espresso">{formatRupiah(estimatedTotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">
                  Ongkir {isDelivery ? '(Himar Delivery)' : '(pickup)'}
                </dt>
                <dd className="font-semibold text-espresso">
                  {deliveryFee > 0 ? formatRupiah(deliveryFee) : 'Gratis'}
                </dd>
              </div>
              <div className="flex items-end justify-between border-t border-line pt-3">
                <dt className="font-semibold text-espresso">Total bayar</dt>
                <dd className="font-display text-2xl text-terracotta">{formatRupiah(grandTotal)}</dd>
              </div>
            </dl>

            {isDelivery && (
              <div className="mt-4 rounded-2xl border border-sage/20 bg-sage/[0.07] p-3.5">
                <div className="flex items-center justify-between text-[0.68rem]">
                  <span className="font-semibold text-sage-dark">Progres minimum delivery</span>
                  <span className="text-muted">{progress}%</span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-sage/15">
                  <div
                    className="h-full rounded-full bg-sage transition-all duration-500"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                {deliveryShortage > 0 ? (
                  <p className="mt-2 text-[0.7rem] leading-5 text-muted">
                    Kurang <strong className="text-espresso">{formatRupiah(deliveryShortage)}</strong>.
                    Menu signature dihitung ganda, jadi lebih mudah mencapai minimum.
                  </p>
                ) : (
                  <p className="mt-2 text-[0.7rem] leading-5 text-muted">
                    Minimum terpenuhi. Menu signature dihitung ganda untuk perhitungan ini.
                  </p>
                )}
              </div>
            )}

            {snapError && (
              <div className="mt-4 flex items-start gap-3 rounded-2xl border border-terracotta/25 bg-terracotta/5 p-3.5 text-xs leading-5 text-muted">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-terracotta" aria-hidden="true" />
                <p>{snapError}</p>
              </div>
            )}

            <button
              type="button"
              onClick={handlePay}
              disabled={isSubmitting || (isDelivery && deliveryShortage > 0)}
              className="btn btn-primary mt-5 w-full"
            >
              <CreditCard className="h-4 w-4" aria-hidden="true" />
              {isSubmitting ? 'Menyiapkan pembayaran…' : `Bayar ${formatRupiah(grandTotal)}`}
            </button>

            <p className="mt-3 flex items-start justify-center gap-1.5 text-center text-[0.65rem] leading-4 text-muted">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sage" aria-hidden="true" />
              Pembayaran aman via Midtrans. Status lunas hanya ditetapkan setelah
              konfirmasi Midtrans.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
