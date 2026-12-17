import React, { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CreditCard, Globe, MapPin, ShoppingBag, Star, Store, Truck, AlertCircle } from 'lucide-react';
import { useCart } from '../features/cart/CartContext.jsx';
import { createOrder, getDeliverySettings } from '../api/orders.js';
import { normalizeError } from '../api/client.js';
import { formatDozenQty, formatRupiah } from '../lib/format.js';
import ImageWithFallback from '../components/ImageWithFallback.jsx';
import { parseMapsUrl, toMapsUrl } from '../lib/location.js';
import { Reveal } from '../components/Motion.jsx';
import toast from 'react-hot-toast';

const LocationPicker = lazy(() => import('../features/checkout/LocationPicker.jsx'));

const DEFAULT_SETTINGS = {
  delivery_enabled: true,
  delivery_fee: 8000,
  delivery_min_order: 30000,
  out_of_town_enabled: true,
  out_of_town_fee: 25000,
  out_of_town_min_qty: 36,
};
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
  const { items, note, signatureQuantity, estimatedTotal, effectiveTotal, clearCart } = useCart();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    customer_name: '',
    customer_phone: '',
    fulfillment_type: 'pickup',
    delivery_address: '',
    delivery_map_url: '',
  });
  const [geoStatus, setGeoStatus] = useState('idle'); // idle | loading | error
  const [isMapOpen, setIsMapOpen] = useState(false);
  const geoRequestRef = useRef(0);
  const [fieldErrors, setFieldErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [snapError, setSnapError] = useState(null);
  const [deliverySettings, setDeliverySettings] = useState(DEFAULT_SETTINGS);

  const sortedItems = useMemo(() => {
    return [...items].sort((a, b) => {
      const aSig = a.category === 'Signature Coffee' ? 0 : 1;
      const bSig = b.category === 'Signature Coffee' ? 0 : 1;
      return aSig - bSig;
    });
  }, [items]);

  const nonSignatureItems = useMemo(
    () => items.filter((item) => item.category !== 'Signature Coffee'),
    [items]
  );

  const isDelivery = form.fulfillment_type === 'delivery';
  const isOutOfTown = form.fulfillment_type === 'out_of_town';
  const isShipping = isDelivery || isOutOfTown;
  const deliveryFee = isDelivery
    ? deliverySettings.delivery_fee
    : isOutOfTown
      ? deliverySettings.out_of_town_fee
      : 0;
  const grandTotal = estimatedTotal + deliveryFee;

  const deliveryMinOrder = deliverySettings.delivery_min_order ?? 30000;
  const deliveryShortage = isDelivery ? Math.max(0, deliveryMinOrder - effectiveTotal) : 0;
  const deliveryProgress =
    deliveryMinOrder > 0 ? Math.min(100, Math.round((effectiveTotal / deliveryMinOrder) * 100)) : 100;

  const outOfTownMinQty = deliverySettings.out_of_town_min_qty ?? 36;
  const outOfTownShortageQty = isOutOfTown ? Math.max(0, outOfTownMinQty - signatureQuantity) : 0;
  const outOfTownProgress =
    outOfTownMinQty > 0
      ? Math.min(100, Math.round((signatureQuantity / outOfTownMinQty) * 100))
      : 100;
  const hasNonSignatureBlock = isOutOfTown && nonSignatureItems.length > 0;

  useEffect(() => {
    document.title = 'Checkout — Himar Coffee Garut';
    let active = true;
    getDeliverySettings()
      .then((data) => {
        if (!active || !data) return;
        setDeliverySettings((prev) => ({ ...prev, ...data }));
        setForm((prev) => {
          if (prev.fulfillment_type === 'delivery' && data.delivery_enabled === false) {
            return { ...prev, fulfillment_type: 'pickup' };
          }
          if (prev.fulfillment_type === 'out_of_town' && data.out_of_town_enabled === false) {
            return { ...prev, fulfillment_type: 'pickup' };
          }
          return prev;
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const setField = (name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const mapPin = useMemo(() => parseMapsUrl(form.delivery_map_url), [form.delivery_map_url]);

  // Pilihan manual membatalkan pencarian GPS yang masih berjalan agar titiknya tidak tertimpa.
  const setMapUrl = (url) => {
    geoRequestRef.current += 1;
    setGeoStatus('idle');
    setField('delivery_map_url', url);
  };

  // Buka peta, lalu pusatkan ke GPS perangkat. Titik disimpan sebagai link Google Maps.
  const handleLocate = () => {
    setIsMapOpen(true);
    if (!navigator.geolocation) {
      setGeoStatus('error');
      return;
    }
    setGeoStatus('loading');
    geoRequestRef.current += 1;
    const requestId = geoRequestRef.current;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (requestId !== geoRequestRef.current) return;
        setMapUrl(toMapsUrl({ lat: pos.coords.latitude, lng: pos.coords.longitude }));
      },
      () => {
        if (requestId === geoRequestRef.current) setGeoStatus('error');
      },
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

    if (isShipping && !form.delivery_address.trim()) {
      errors.delivery_address = isOutOfTown
        ? 'Alamat lengkap beserta kota/kabupaten wajib diisi untuk Order Luar Kota'
        : 'Alamat pengiriman wajib diisi untuk Himar Delivery';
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
        delivery_address: isShipping ? form.delivery_address.trim() : undefined,
        delivery_map_url: isShipping && form.delivery_map_url.trim() ? form.delivery_map_url.trim() : undefined,
      });

      try {
        await loadSnapScript(import.meta.env.VITE_MIDTRANS_CLIENT_KEY);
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
      <div className="craft-ui-layer bg-[#fffbf2] py-14 md:py-24 text-black">
        <div className="mx-auto max-w-2xl px-6 text-center">
          <ShoppingBag className="mx-auto mb-5 h-10 w-10 text-[#6f4e2a]" aria-hidden="true" />
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#6f4e2a]">Keranjang Kosong</p>
          <h1
            className="mt-4 text-3xl uppercase leading-[0.98] text-black md:text-5xl"
            style={{ fontFamily: 'var(--craft-font-display)' }}
          >
            Belum ada pesanan untuk di-checkout.
          </h1>
          <p className="mx-auto mt-5 max-w-md text-sm leading-7 text-[#444444]">
            Pilih racikan favoritmu dari katalog — termasuk menu Signature Coffee yang dihitung 2× untuk Himar Delivery.
          </p>
          <button
            type="button"
            onClick={() => navigate('/menu')}
            className="mt-8 inline-flex min-h-12 items-center justify-center border border-black !bg-black px-7 text-xs font-bold uppercase tracking-[0.16em] !text-white transition hover:!bg-[#1e1d19]"
          >
            Buka Katalog Menu
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="craft-ui-layer bg-[#fffbf2] text-black">
      <section className="border-b border-black bg-[#1e1d19] text-white">
        <div className="mx-auto max-w-[1520px] px-4 py-8 sm:px-8 md:py-16 lg:px-12">
          <p
            className="text-2xl md:text-3xl text-[#c7a17a]"
            style={{ fontFamily: 'var(--craft-font-script)' }}
          >
            Checkout Online · Midtrans
          </p>
          <h1
            className="mt-2 text-3xl uppercase leading-[0.96] tracking-[0.02em] text-white md:text-6xl"
            style={{ fontFamily: 'var(--craft-font-display)' }}
          >
            Selesaikan pesananmu.
          </h1>
        </div>
      </section>

      <div className="mx-auto max-w-[1170px] px-4 py-8 sm:px-6 md:py-16">
        <div className="grid gap-12 lg:grid-cols-[1.1fr_0.9fr]">
          {/* Form pelanggan & metode */}
          <section aria-label="Data pemesan">
            <h2
              className="border-b border-black pb-3 text-2xl md:text-3xl uppercase tracking-[0.03em] text-black"
              style={{ fontFamily: 'var(--craft-font-display)' }}
            >
              Data Pemesan
            </h2>

            <div className="mt-6 grid gap-5">
              <div>
                <label htmlFor="customer_name" className="text-xs font-bold uppercase tracking-[0.14em] text-black">
                  Nama lengkap
                </label>
                <input
                  id="customer_name"
                  type="text"
                  value={form.customer_name}
                  onChange={(e) => setField('customer_name', e.target.value)}
                  placeholder="Contoh: Budi Santoso"
                  maxLength={60}
                  className={`mt-2 min-h-12 w-full border !bg-white px-4 text-sm text-black placeholder:text-[#54595f]/70 focus:outline-none ${
                    fieldErrors.customer_name ? 'border-[#d22226]' : 'border-black/35 focus:border-black'
                  }`}
                />
                {fieldErrors.customer_name && (
                  <p className="mt-2 text-xs font-medium text-[#d22226]">{fieldErrors.customer_name}</p>
                )}
              </div>

              <div>
                <label htmlFor="customer_phone" className="text-xs font-bold uppercase tracking-[0.14em] text-black">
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
                  className={`mt-2 min-h-12 w-full border !bg-white px-4 text-sm text-black placeholder:text-[#54595f]/70 focus:outline-none ${
                    fieldErrors.customer_phone ? 'border-[#d22226]' : 'border-black/35 focus:border-black'
                  }`}
                />
                {fieldErrors.customer_phone && (
                  <p className="mt-2 text-xs font-medium text-[#d22226]">{fieldErrors.customer_phone}</p>
                )}
              </div>
            </div>

            <h2
              className="mt-10 border-b border-black pb-3 text-2xl md:text-3xl uppercase tracking-[0.03em] text-black"
              style={{ fontFamily: 'var(--craft-font-display)' }}
            >
              Metode Pesanan
            </h2>
            <div className="mt-5 grid gap-3 md:grid-cols-3">
              <button
                type="button"
                onClick={() => setField('fulfillment_type', 'pickup')}
                aria-pressed={form.fulfillment_type === 'pickup'}
                className={`flex min-h-28 items-start gap-3 border p-4 text-left transition-all duration-200 active:scale-[0.98] ${
                  form.fulfillment_type === 'pickup'
                    ? 'border-black !bg-black !text-white'
                    : 'border-black/25 !bg-white !text-black hover:border-black'
                }`}
              >
                <Store
                  className={`mt-0.5 h-5 w-5 shrink-0 ${
                    form.fulfillment_type === 'pickup' ? 'text-[#c7a17a]' : 'text-[#6f4e2a]'
                  }`}
                  aria-hidden="true"
                />
                <span>
                  <span className="block text-sm font-bold">Ambil di Kedai</span>
                  <span
                    className={`mt-1 block text-xs leading-5 ${
                      form.fulfillment_type === 'pickup' ? 'text-white/78' : 'text-[#444444]'
                    }`}
                  >
                    Tanpa ongkir, tanpa minimum order. Ambil langsung di Jl. Ahmad Yani No. 202, Garut Kota.
                  </span>
                </span>
              </button>

              <button
                type="button"
                disabled={!deliverySettings.delivery_enabled}
                onClick={() => setField('fulfillment_type', 'delivery')}
                aria-pressed={isDelivery}
                className={`flex min-h-28 items-start gap-3 border p-4 text-left transition-all duration-200 ${
                  !deliverySettings.delivery_enabled
                    ? 'cursor-not-allowed border-black/15 !bg-[#f3ecde] !text-black/60 opacity-60'
                    : isDelivery
                      ? 'border-black !bg-black !text-white active:scale-[0.98]'
                      : 'border-black/25 !bg-white !text-black hover:border-black active:scale-[0.98]'
                }`}
              >
                <Truck
                  className={`mt-0.5 h-5 w-5 shrink-0 ${isDelivery ? 'text-[#c7a17a]' : 'text-[#6f4e2a]'}`}
                  aria-hidden="true"
                />
                <span>
                  <span className="flex flex-wrap items-center gap-1.5 text-sm font-bold">
                    Himar Delivery
                    {!deliverySettings.delivery_enabled && (
                      <span className="bg-[#d22226] px-1.5 py-0.5 text-[0.55rem] uppercase tracking-[0.08em] text-white">
                        Tutup
                      </span>
                    )}
                  </span>
                  <span
                    className={`mt-1 block text-xs leading-5 ${isDelivery ? 'text-white/78' : 'text-[#444444]'}`}
                  >
                    {deliverySettings.delivery_enabled
                      ? `Ongkir flat ${formatRupiah(deliverySettings.delivery_fee)}. Min. ${formatRupiah(deliveryMinOrder)} — menu signature dihitung 2×.`
                      : 'Sedang dinonaktifkan sementara oleh kedai.'}
                  </span>
                </span>
              </button>

              <button
                type="button"
                disabled={!deliverySettings.out_of_town_enabled}
                onClick={() => setField('fulfillment_type', 'out_of_town')}
                aria-pressed={isOutOfTown}
                className={`flex min-h-28 items-start gap-3 border p-4 text-left transition-all duration-200 ${
                  !deliverySettings.out_of_town_enabled
                    ? 'cursor-not-allowed border-black/15 !bg-[#f3ecde] !text-black/60 opacity-60'
                    : isOutOfTown
                      ? 'border-black !bg-black !text-white active:scale-[0.98]'
                      : 'border-black/25 !bg-white !text-black hover:border-black active:scale-[0.98]'
                }`}
              >
                <Globe
                  className={`mt-0.5 h-5 w-5 shrink-0 ${isOutOfTown ? 'text-[#c7a17a]' : 'text-[#6f4e2a]'}`}
                  aria-hidden="true"
                />
                <span>
                  <span className="flex flex-wrap items-center gap-1.5 text-sm font-bold">
                    Order Luar Kota
                    {deliverySettings.out_of_town_enabled ? (
                      <span
                        className={`px-1.5 py-0.5 text-[0.55rem] uppercase tracking-[0.08em] ${
                          isOutOfTown ? 'bg-[#c7a17a] text-black' : 'bg-black text-[#c7a17a]'
                        }`}
                      >
                        Signature Only
                      </span>
                    ) : (
                      <span className="bg-[#d22226] px-1.5 py-0.5 text-[0.55rem] uppercase tracking-[0.08em] text-white">
                        Tutup
                      </span>
                    )}
                  </span>
                  <span
                    className={`mt-1 block text-xs leading-5 ${isOutOfTown ? 'text-white/78' : 'text-[#444444]'}`}
                  >
                    {deliverySettings.out_of_town_enabled
                      ? `Khusus Signature Coffee. Min. ${formatDozenQty(outOfTownMinQty)} (boleh campur rasa), ongkir ${formatRupiah(deliverySettings.out_of_town_fee)}.`
                      : 'Sedang dinonaktifkan sementara oleh kedai.'}
                  </span>
                </span>
              </button>
            </div>

            {isShipping && (
              <div className="card-cascade mt-5">
                <label htmlFor="delivery_address" className="text-xs font-bold uppercase tracking-[0.14em] text-black">
                  <MapPin className="mr-1 inline h-4 w-4 text-[#6f4e2a]" aria-hidden="true" />
                  {isOutOfTown ? 'Alamat tujuan luar kota (wajib lengkap)' : 'Alamat pengiriman'}
                </label>
                <textarea
                  id="delivery_address"
                  value={form.delivery_address}
                  onChange={(e) => setField('delivery_address', e.target.value)}
                  placeholder={
                    isOutOfTown
                      ? 'Nama jalan, nomor rumah, kecamatan, kota/kabupaten, provinsi, kode pos'
                      : 'Nama jalan, nomor rumah, patokan, kelurahan/kecamatan (area Garut)'
                  }
                  rows={3}
                  maxLength={250}
                  className={`mt-2 w-full resize-none border !bg-white p-3 text-sm leading-6 text-black placeholder:text-[#54595f]/70 focus:outline-none ${
                    fieldErrors.delivery_address ? 'border-[#d22226]' : 'border-black/35 focus:border-black'
                  }`}
                />
                <div className="mt-1 flex justify-between text-xs text-[#54595f]">
                  {fieldErrors.delivery_address ? (
                    <span className="text-[#d22226]">{fieldErrors.delivery_address}</span>
                  ) : (
                    <span />
                  )}
                  <span>{form.delivery_address.length}/250</span>
                </div>

                {/* Titik lokasi: pin point di peta, GPS perangkat, atau tempel link Google Maps */}
                <div className="mt-4 border border-dashed border-black/40 bg-[#f3ecde] p-4">
                  <p className="text-xs font-bold uppercase tracking-[0.12em] text-black">
                    Titik lokasi (Google Maps)
                  </p>
                  <p className="mt-1 text-xs text-[#444444]">
                    Bantu kurir menemukan titik tepatnya. Opsional, tapi sangat membantu.
                  </p>
                  <button
                    type="button"
                    onClick={handleLocate}
                    disabled={geoStatus === 'loading'}
                    className="mt-3 inline-flex min-h-11 items-center gap-2 border border-black !bg-black px-4 py-2 text-xs font-bold uppercase tracking-[0.12em] !text-white transition hover:!bg-[#1e1d19] disabled:opacity-60"
                  >
                    <MapPin className="h-4 w-4" aria-hidden="true" />
                    {geoStatus === 'loading' ? 'Mencari lokasi…' : isMapOpen ? 'Gunakan lokasi saya' : 'Set titik di peta'}
                  </button>
                  {isMapOpen && (
                    <div className="mt-3">
                      <Suspense
                        fallback={<div className="skeleton-shimmer h-80 w-full border border-black" aria-hidden="true" />}
                      >
                        <LocationPicker value={mapPin} onChange={(point) => setMapUrl(toMapsUrl(point))} />
                      </Suspense>
                      <p className="mt-2 text-xs text-[#444444]">
                        {mapPin
                          ? 'Geser pin atau ketuk peta untuk menyesuaikan titiknya.'
                          : 'Ketuk peta untuk menaruh pin di lokasimu.'}
                      </p>
                    </div>
                  )}
                  {geoStatus === 'error' && (
                    <p className="mt-2 text-xs text-[#d22226]">
                      Lokasi GPS tidak tersedia. Geser peta lalu ketuk titik lokasimu, atau tempel link Google Maps di bawah.
                    </p>
                  )}
                  {form.delivery_map_url && (
                    <p className="mt-2 text-xs text-[#444444]">
                      Titik tersimpan —{' '}
                      <a
                        href={form.delivery_map_url}
                        target="_blank"
                        rel="noreferrer"
                        className="font-bold text-black underline"
                      >
                        lihat di Google Maps
                      </a>
                    </p>
                  )}
                  <input
                    type="url"
                    value={form.delivery_map_url}
                    onChange={(e) => setMapUrl(e.target.value)}
                    placeholder="atau tempel link Google Maps di sini"
                    maxLength={500}
                    className="mt-3 w-full border border-black/30 !bg-white p-2.5 text-sm text-black placeholder:text-[#54595f]/70 focus:border-black focus:outline-none"
                  />
                  {fieldErrors.delivery_map_url && (
                    <p className="mt-1 text-xs text-[#d22226]">{fieldErrors.delivery_map_url}</p>
                  )}
                </div>
              </div>
            )}
          </section>

          {/* Ringkasan pesanan */}
          <Reveal variant="up" delay={100} className="h-fit">
            <section aria-label="Ringkasan pesanan" className="border border-black bg-white p-6 md:p-8">
              <h2
                className="text-2xl md:text-3xl uppercase tracking-[0.03em] text-black"
                style={{ fontFamily: 'var(--craft-font-display)' }}
              >
                Ringkasan Pesanan
              </h2>

              <div className="mt-5 divide-y divide-black/15 border-y border-black">
                {sortedItems.map((item) => {
                  const unitPrice = item.price + (item.extra_price || 0);
                  const isSignature = item.category === 'Signature Coffee';
                  return (
                    <div key={`${item.menu_id}-${item.variant || 'default'}`} className="flex items-start gap-3 py-3.5">
                      <div className="h-14 w-14 shrink-0 overflow-hidden">
                        <ImageWithFallback
                          src={item.image_url}
                          alt=""
                          aspectRatio="h-full w-full"
                          fallbackLabel=""
                          fallback="emblem"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <p className="break-words text-sm font-bold text-black">{item.name}</p>
                          {isSignature && (
                            <span className="inline-flex shrink-0 items-center gap-1 bg-black px-1.5 py-0.5 text-[0.55rem] font-bold uppercase tracking-[0.1em] text-[#c7a17a]">
                              <Star className="h-2.5 w-2.5" aria-hidden="true" />
                              Signature
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-[#54595f]">
                          {item.variant ? `${item.variant} · ` : ''}x{item.quantity}
                        </p>
                      </div>
                      <p className="shrink-0 text-sm font-bold text-black">{formatRupiah(unitPrice * item.quantity)}</p>
                    </div>
                  );
                })}
              </div>

              <dl className="mt-5 space-y-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-[#444444]">Subtotal</dt>
                  <dd className="font-semibold text-black">{formatRupiah(estimatedTotal)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#444444]">
                    Ongkir {isDelivery ? '(Himar Delivery)' : isOutOfTown ? '(Luar Kota)' : '(pickup)'}
                  </dt>
                  <dd className="font-semibold text-black">{deliveryFee > 0 ? formatRupiah(deliveryFee) : 'Gratis'}</dd>
                </div>
                <div className="flex justify-between border-t border-black pt-3 text-base">
                  <dt className="font-bold uppercase tracking-[0.06em] text-black">Total bayar</dt>
                  <dd
                    className="text-2xl md:text-3xl leading-none text-black"
                    style={{ fontFamily: 'var(--craft-font-display)' }}
                  >
                    {formatRupiah(grandTotal)}
                  </dd>
                </div>
              </dl>

              {isDelivery && (
                <div className="mt-5 border border-black bg-[#f3ecde] p-4 text-xs leading-5 text-black">
                  <div className="flex items-center justify-between font-bold uppercase tracking-[0.08em]">
                    <span>Progres Minimum Himar Delivery</span>
                    <span>{deliveryProgress}%</span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden bg-black/15">
                    <div
                      className="h-full bg-black transition-[width] duration-500 ease-[var(--ease-out-expo)]"
                      style={{ width: `${deliveryProgress}%` }}
                    />
                  </div>
                  {deliveryShortage > 0 ? (
                    <p className="mt-2.5 text-[#444444]">
                      Kurang <strong className="text-black">{formatRupiah(deliveryShortage)}</strong> untuk mencapai minimum
                      Himar Delivery. Menu signature dihitung ganda — tambah menu signature untuk lebih mudah mencapai minimum.
                    </p>
                  ) : (
                    <p className="mt-2.5 font-semibold text-black">
                      Syarat minimum Himar Delivery terpenuhi. Pesanan siap diantar!
                    </p>
                  )}
                </div>
              )}

              {isOutOfTown && (
                <div className="mt-5 space-y-3">
                  {hasNonSignatureBlock && (
                    <div className="flex items-start gap-3 border border-[#d22226] bg-[#fff5f5] p-4 text-xs leading-5 text-black">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#d22226]" aria-hidden="true" />
                      <div>
                        <p className="font-bold uppercase tracking-[0.06em] text-[#d22226]">
                          Khusus Produk Signature Coffee
                        </p>
                        <p className="mt-1 text-[#444444]">
                          Order Luar Kota hanya bisa berisi kategori <strong>Signature Coffee</strong>. Hapus item berikut dari keranjang untuk melanjutkan:{' '}
                          <strong className="text-black">
                            {nonSignatureItems.map((i) => i.name).join(', ')}
                          </strong>
                          .
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="border border-black bg-[#f3ecde] p-4 text-xs leading-5 text-black">
                    <div className="flex items-center justify-between font-bold uppercase tracking-[0.08em]">
                      <span>Minimum Order Luar Kota</span>
                      <span>
                        {signatureQuantity} / {outOfTownMinQty} item ({outOfTownProgress}%)
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden bg-black/15">
                      <div
                        className="h-full bg-black transition-[width] duration-500 ease-[var(--ease-out-expo)]"
                        style={{ width: `${outOfTownProgress}%` }}
                      />
                    </div>
                    {outOfTownShortageQty > 0 ? (
                      <p className="mt-2.5 text-[#444444]">
                        Minimum pesanan luar kota adalah <strong>{formatDozenQty(outOfTownMinQty)}</strong> menu Signature Coffee (total gabungan, boleh campur rasa). Kurang{' '}
                        <strong className="text-black">{outOfTownShortageQty} item</strong> lagi.
                      </p>
                    ) : (
                      <p className="mt-2.5 font-semibold text-black">
                        Syarat minimum {formatDozenQty(outOfTownMinQty)} Signature Coffee terpenuhi!
                      </p>
                    )}
                  </div>
                </div>
              )}

              {snapError && (
                <div className="mt-5 flex items-start gap-3 border border-[#d22226] bg-[#fff5f5] p-4 text-xs leading-5 text-black">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#d22226]" aria-hidden="true" />
                  <p>{snapError}</p>
                </div>
              )}

              <button
                type="button"
                onClick={handlePay}
                disabled={
                  isSubmitting ||
                  (isDelivery && (!deliverySettings.delivery_enabled || deliveryShortage > 0)) ||
                  (isOutOfTown &&
                    (!deliverySettings.out_of_town_enabled ||
                      hasNonSignatureBlock ||
                      outOfTownShortageQty > 0))
                }
                className="mt-6 inline-flex min-h-13 w-full items-center justify-center gap-2.5 border border-black !bg-black px-6 text-xs font-bold uppercase tracking-[0.16em] !text-white transition hover:!bg-[#1e1d19] disabled:cursor-not-allowed disabled:!bg-[#54595f] disabled:border-[#54595f]"
              >
                <CreditCard className="h-4 w-4" aria-hidden="true" />
                {isSubmitting ? 'Menyiapkan pembayaran…' : `Bayar ${formatRupiah(grandTotal)}`}
              </button>
              <p className="mt-3 text-center text-[0.68rem] leading-5 text-[#444444]">
                Pembayaran aman via Midtrans (QRIS, e-wallet, VA, kartu). Status pesanan hanya dianggap lunas setelah konfirmasi dari Midtrans.
              </p>
            </section>
          </Reveal>
        </div>
      </div>
    </div>
  );
}
