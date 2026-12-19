import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, LocateFixed } from 'lucide-react';
import { LayoutGroup, motion } from 'motion/react';
import { useCart } from '../features/cart/CartContext.jsx';
import { isTableSessionFresh, useTableSession } from '../features/table/TableSessionContext.jsx';
import { createOrder, getDeliverySettings } from '../api/orders.js';
import { normalizeError } from '../api/client.js';
import { formatDozenQty, formatRupiah } from '../lib/format.js';
import ImageWithFallback from '../components/ImageWithFallback.jsx';
import CountUp from '../components/fx/CountUp.jsx';
import toast from 'react-hot-toast';

const DEFAULT_SETTINGS = {
  delivery_enabled: true,
  delivery_fee: 8000,
  delivery_min_order: 30000,
  out_of_town_enabled: true,
  out_of_town_fee: 25000,
  out_of_town_min_qty: 36,
  dine_in_enabled: true,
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

const inputBase =
  'mt-2 w-full rounded-2xl border bg-roast px-4 text-foam placeholder:text-husk/70 focus:outline-none transition-colors';

function Field({ id, label, hint, error, children }) {
  return (
    <div>
      <label htmlFor={id} className="font-semibold text-foam">
        {label}
      </label>
      {hint && <p className="mt-0.5 text-sm text-husk">{hint}</p>}
      {children}
      {error && (
        <p className="mt-2 text-sm text-sand" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

function Progress({ value, done }) {
  return (
    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-crema-high" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={value}>
      <div
        className={`h-full rounded-full transition-[width] duration-500 ease-[var(--ease-out-expo)] ${done ? 'bg-facet' : 'bg-sand'}`}
        style={{ width: `${value}%` }}
      />
    </div>
  );
}

export default function Checkout() {
  const { items, note, signatureQuantity, estimatedTotal, effectiveTotal, clearCart } = useCart();
  const navigate = useNavigate();
  const { table, clearTable } = useTableSession();

  const [form, setForm] = useState({
    customer_name: '',
    customer_phone: '',
    fulfillment_type: table ? 'dine_in' : 'pickup',
    delivery_address: '',
    delivery_map_url: '',
  });
  const [geoStatus, setGeoStatus] = useState('idle'); // idle | loading | error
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

  const isDineIn = form.fulfillment_type === 'dine_in';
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
    document.title = 'Checkout | Himar Coffee Garut';
    let active = true;
    getDeliverySettings()
      .then((data) => {
        if (!active || !data) return;
        setDeliverySettings((prev) => ({ ...prev, ...data }));
        setForm((prev) => {
          if (prev.fulfillment_type === 'dine_in' && data.dine_in_enabled === false) {
            return { ...prev, fulfillment_type: 'pickup' };
          }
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

  // Sesi meja hilang (keluar dari mode meja, atau ditolak server): jangan tertinggal di dine_in.
  useEffect(() => {
    if (!table) setForm((prev) => (prev.fulfillment_type === 'dine_in' ? { ...prev, fulfillment_type: 'pickup' } : prev));
  }, [table]);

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
      errors.customer_name = 'Isi nama minimal 2 huruf';
    }

    const digits = form.customer_phone.replace(/\D/g, '');
    if (isDineIn && digits.length === 0) {
      // Nomor WhatsApp boleh kosong untuk makan di tempat.
    } else if (digits.length < 9 || digits.length > 16 || !/^(0|62|8)\d+$/.test(digits)) {
      errors.customer_phone = 'Nomor HP belum benar. Contoh: 081234567890';
    }

    if (isShipping && !form.delivery_address.trim()) {
      errors.delivery_address = isOutOfTown
        ? 'Isi alamat lengkap sampai kota/kabupaten untuk order luar kota'
        : 'Isi alamat pengantaran untuk Himar Delivery';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handlePay = async () => {
    if (items.length === 0 || isSubmitting) return;
    if (!validateForm()) return;

    if (isDineIn && !isTableSessionFresh()) {
      clearTable();
      toast.error('Sesi meja berakhir. Scan ulang QR di mejamu.');
      return;
    }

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
        customer_phone: isDineIn && !form.customer_phone.trim() ? undefined : form.customer_phone.trim(),
        fulfillment_type: form.fulfillment_type,
        table_code: isDineIn ? table?.code : undefined,
        delivery_address: isShipping ? form.delivery_address.trim() : undefined,
        delivery_map_url: isShipping && form.delivery_map_url.trim() ? form.delivery_map_url.trim() : undefined,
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
            setSnapError('Pembayaran belum berhasil. Coba bayar lagi, atau hubungi barista lewat WhatsApp.');
          },
          onClose: () => {
            setIsSubmitting(false);
            toast('Pembayaran ditutup. Pesananmu menunggu dibayar.', { icon: '!' });
          },
        });
      } catch {
        // snap.js gagal dimuat → fallback redirect ke halaman pembayaran Midtrans.
        window.location.href = order.redirect_url;
      }
    } catch (err) {
      setIsSubmitting(false);
      const normalized = normalizeError(err);
      if (Array.isArray(normalized.details) && normalized.details.some((d) => d.field === 'table_code')) {
        clearTable();
        setField('fulfillment_type', 'pickup');
        toast.error(normalized.details.find((d) => d.field === 'table_code').message || normalized.message);
        return;
      }
      if (normalized.details && Array.isArray(normalized.details)) {
        const mapped = {};
        normalized.details.forEach((d) => {
          if (d.field) mapped[d.field] = d.message;
        });
        setFieldErrors(mapped);
      }
      toast.error(normalized.message || 'Pesanan belum bisa dibuat. Coba lagi.');
    }
  };

  const payDisabled =
    isSubmitting ||
    (isDelivery && (!deliverySettings.delivery_enabled || deliveryShortage > 0)) ||
    (isOutOfTown && (!deliverySettings.out_of_town_enabled || hasNonSignatureBlock || outOfTownShortageQty > 0));

  const payLabel = isSubmitting ? 'Menyiapkan pembayaran…' : 'Bayar sekarang';

  if (items.length === 0) {
    return (
      <div className="wrap py-24 text-center">
        <h1 className="headline text-4xl">Keranjang masih kosong</h1>
        <p className="mx-auto mt-4 max-w-sm text-husk">Pilih menu dulu, lalu kembali ke sini untuk membayar.</p>
        <button type="button" onClick={() => navigate('/menu')} className="btn-sand mt-8">
          Lihat menu
        </button>
      </div>
    );
  }

  const methods = [
    ...(table
      ? [
          {
            key: 'dine_in',
            title: `Makan di tempat, Meja ${table.number}`,
            desc: deliverySettings.dine_in_enabled === false ? 'Sedang ditutup. Pesan langsung di kasir.' : 'Diantar ke mejamu. Tanpa ongkir.',
            enabled: deliverySettings.dine_in_enabled !== false,
          },
        ]
      : []),
    {
      key: 'pickup',
      title: 'Ambil di kedai',
      desc: 'Tanpa ongkir dan tanpa minimum.',
      enabled: true,
    },
    {
      key: 'delivery',
      title: 'Himar Delivery',
      desc: deliverySettings.delivery_enabled
        ? `Area Garut. Ongkir ${formatRupiah(deliverySettings.delivery_fee)}, minimum ${formatRupiah(deliveryMinOrder)}.`
        : 'Sedang tutup sementara.',
      enabled: deliverySettings.delivery_enabled,
    },
    {
      key: 'out_of_town',
      title: 'Luar kota',
      desc: deliverySettings.out_of_town_enabled
        ? `Khusus Signature Coffee, minimal ${formatDozenQty(outOfTownMinQty)}. Ongkir ${formatRupiah(deliverySettings.out_of_town_fee)}.`
        : 'Sedang tutup sementara.',
      enabled: deliverySettings.out_of_town_enabled,
    },
  ];

  return (
    <div className="wrap pb-[var(--section-space)] pt-8 md:pt-14">
      <h1 className="display text-[clamp(2.6rem,7vw,4.5rem)]">Checkout</h1>

      <div className="mt-10 grid gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:gap-14">
        <div className="grid content-start gap-10">
          {/* Data pemesan */}
          <section aria-labelledby="buyer-title" className="grid gap-5">
            <h2 id="buyer-title" className="headline text-2xl">Data pemesan</h2>
            <Field id="customer_name" label="Nama" error={fieldErrors.customer_name}>
              <input
                id="customer_name"
                type="text"
                autoComplete="name"
                value={form.customer_name}
                onChange={(e) => setField('customer_name', e.target.value)}
                placeholder={isDineIn ? 'Nama untuk dipanggil saat pesanan diantar' : 'Nama untuk dipanggil saat pesanan siap'}
                maxLength={60}
                aria-invalid={Boolean(fieldErrors.customer_name)}
                className={`${inputBase} min-h-12 ${fieldErrors.customer_name ? 'border-sand' : 'border-line-strong focus:border-sand'}`}
              />
            </Field>
            <Field
              id="customer_phone"
              label={isDineIn ? 'Nomor WhatsApp (opsional)' : 'Nomor WhatsApp'}
              hint={isDineIn ? 'Isi kalau mau dikabari lewat WhatsApp.' : 'Dipakai barista untuk mengabari status pesanan.'}
              error={fieldErrors.customer_phone}>
              <input
                id="customer_phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={form.customer_phone}
                onChange={(e) => setField('customer_phone', e.target.value)}
                placeholder="081234567890"
                maxLength={18}
                aria-invalid={Boolean(fieldErrors.customer_phone)}
                className={`${inputBase} min-h-12 ${fieldErrors.customer_phone ? 'border-sand' : 'border-line-strong focus:border-sand'}`}
              />
            </Field>
          </section>

          {/* Metode */}
          <section aria-labelledby="method-title">
            <h2 id="method-title" className="headline text-2xl">Cara terima pesanan</h2>
            <LayoutGroup id="checkout-method">
              <div role="radiogroup" aria-labelledby="method-title" className="mt-5 grid gap-2">
                {methods.map((m) => {
                  const active = form.fulfillment_type === m.key;
                  return (
                    <button
                      key={m.key}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      disabled={!m.enabled}
                      onClick={() => setField('fulfillment_type', m.key)}
                      className={`relative flex min-h-[4.5rem] items-center gap-4 rounded-[var(--radius-card)] border px-5 py-4 text-left transition-colors duration-300 disabled:cursor-not-allowed disabled:opacity-45 ${
                        active ? 'border-sand' : 'border-line-strong hover:border-sand/50'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="method-bg"
                          className="absolute inset-0 rounded-[var(--radius-card)] bg-sand/[0.07]"
                          transition={{ type: 'spring', stiffness: 380, damping: 34 }}
                        />
                      )}
                      <span
                        aria-hidden="true"
                        className={`relative flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${active ? 'border-sand' : 'border-husk'}`}
                      >
                        {active && <span className="h-2.5 w-2.5 rounded-full bg-sand" />}
                      </span>
                      <span className="relative">
                        <span className="block font-semibold text-foam">{m.title}</span>
                        <span className="mt-0.5 block text-sm leading-6 text-husk">{m.desc}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </LayoutGroup>
          </section>

          {isShipping && (
            <section aria-labelledby="address-title" className="grid gap-5">
              <h2 id="address-title" className="headline text-2xl">Alamat</h2>
              <Field
                id="delivery_address"
                label={isOutOfTown ? 'Alamat lengkap' : 'Alamat pengantaran'}
                hint={isOutOfTown ? 'Sampai kota/kabupaten, provinsi, dan kode pos.' : 'Nama jalan, nomor rumah, dan patokan di area Garut.'}
                error={fieldErrors.delivery_address}
              >
                <textarea
                  id="delivery_address"
                  value={form.delivery_address}
                  onChange={(e) => setField('delivery_address', e.target.value)}
                  rows={3}
                  maxLength={250}
                  autoComplete="street-address"
                  aria-invalid={Boolean(fieldErrors.delivery_address)}
                  className={`${inputBase} resize-none py-3 leading-6 ${fieldErrors.delivery_address ? 'border-sand' : 'border-line-strong focus:border-sand'}`}
                />
                <p className="mt-1 text-right text-xs text-husk">{form.delivery_address.length}/250</p>
              </Field>

              <div className="rounded-[var(--radius-card)] border border-dashed border-line-strong p-4">
                <p className="font-semibold text-foam">Titik lokasi di Google Maps</p>
                <p className="mt-0.5 text-sm text-husk">Opsional, tapi memudahkan kurir menemukan alamatmu.</p>
                <button type="button" onClick={handleSetMaps} disabled={geoStatus === 'loading'} className="btn-ghost mt-3 min-h-11 disabled:opacity-60">
                  <LocateFixed className="h-4 w-4" aria-hidden="true" />
                  {geoStatus === 'loading' ? 'Mencari lokasi…' : 'Pakai lokasi saya'}
                </button>
                {geoStatus === 'error' && (
                  <p className="mt-2 text-sm text-sand">Lokasi tidak bisa diambil. Izinkan akses lokasi, atau tempel link Google Maps di bawah.</p>
                )}
                {form.delivery_map_url && (
                  <p className="mt-2 text-sm text-husk">
                    Titik tersimpan.{' '}
                    <a href={form.delivery_map_url} target="_blank" rel="noreferrer" className="text-sand underline underline-offset-4">
                      Cek di Google Maps
                    </a>
                  </p>
                )}
                <label htmlFor="delivery_map_url" className="sr-only">Link Google Maps</label>
                <input
                  id="delivery_map_url"
                  type="url"
                  value={form.delivery_map_url}
                  onChange={(e) => {
                    setGeoStatus('idle');
                    setField('delivery_map_url', e.target.value);
                  }}
                  placeholder="Atau tempel link Google Maps"
                  maxLength={500}
                  className={`${inputBase} min-h-11 border-line-strong text-sm focus:border-sand`}
                />
                {fieldErrors.delivery_map_url && <p className="mt-1 text-sm text-sand">{fieldErrors.delivery_map_url}</p>}
              </div>
            </section>
          )}
        </div>

        {/* Ringkasan */}
        <aside aria-labelledby="summary-title" className="h-fit rounded-[var(--radius-sheet)] bg-crema p-5 md:p-7 lg:sticky lg:top-24">
          <h2 id="summary-title" className="headline text-2xl">Ringkasan</h2>

          <ul className="mt-5 divide-y divide-line">
            {sortedItems.map((item) => {
              const unit = item.price + (item.extra_price || 0);
              const isSignature = item.category === 'Signature Coffee';
              return (
                <li key={`${item.menu_id}-${item.variant || 'default'}`} className="flex items-center gap-3 py-3">
                  <div className="h-12 w-12 shrink-0">
                    <ImageWithFallback tone="night" src={item.image_url} alt="" aspectRatio="aspect-square" rounded="rounded-xl" fallbackLabel="" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-foam">{item.name}</p>
                    <p className="text-sm text-husk">
                      {[item.variant, `${item.quantity}×`, isSignature ? 'Signature' : null].filter(Boolean).join(', ')}
                    </p>
                  </div>
                  <p className="tabular-nums text-sand">{formatRupiah(unit * item.quantity)}</p>
                </li>
              );
            })}
          </ul>

          <dl className="mt-4 grid gap-2 border-t border-line pt-4">
            <div className="flex justify-between">
              <dt className="text-husk">Subtotal</dt>
              <dd className="tabular-nums text-foam">{formatRupiah(estimatedTotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-husk">Ongkir</dt>
              <dd className="tabular-nums text-foam">{deliveryFee > 0 ? formatRupiah(deliveryFee) : 'Gratis'}</dd>
            </div>
            <div className="mt-2 flex items-baseline justify-between border-t border-line pt-3">
              <dt className="font-semibold text-foam">Total bayar</dt>
              <dd className="headline text-2xl tabular-nums">
                <CountUp value={grandTotal} format={formatRupiah} />
              </dd>
            </div>
          </dl>

          {isDelivery && (
            <div className="mt-5 rounded-[var(--radius-card)] bg-roast p-4 text-sm">
              <div className="flex justify-between">
                <span className="font-semibold text-foam">Minimum delivery</span>
                <span className={deliveryShortage > 0 ? 'text-husk' : 'text-facet'}>{deliveryShortage > 0 ? `${deliveryProgress}%` : 'Terpenuhi'}</span>
              </div>
              <Progress value={deliveryProgress} done={deliveryShortage === 0} />
              {deliveryShortage > 0 && (
                <p className="mt-3 leading-6 text-husk">
                  Kurang {formatRupiah(deliveryShortage)}. Signature Coffee dihitung 2×, jadi menambah satu Signature lebih cepat memenuhi minimum.
                </p>
              )}
            </div>
          )}

          {isOutOfTown && (
            <div className="mt-5 grid gap-3">
              {hasNonSignatureBlock && (
                <div className="flex gap-3 rounded-[var(--radius-card)] border border-sand/40 p-4 text-sm leading-6" role="alert">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-sand" aria-hidden="true" />
                  <p className="text-husk">
                    Order luar kota hanya untuk Signature Coffee. Hapus dulu dari keranjang:{' '}
                    <span className="text-foam">{nonSignatureItems.map((i) => i.name).join(', ')}</span>.
                  </p>
                </div>
              )}
              <div className="rounded-[var(--radius-card)] bg-roast p-4 text-sm">
                <div className="flex justify-between">
                  <span className="font-semibold text-foam">Signature Coffee</span>
                  <span className={outOfTownShortageQty > 0 ? 'tabular-nums text-husk' : 'text-facet'}>
                    {signatureQuantity}/{outOfTownMinQty} item
                  </span>
                </div>
                <Progress value={outOfTownProgress} done={outOfTownShortageQty === 0} />
                <p className="mt-3 leading-6 text-husk">
                  {outOfTownShortageQty > 0
                    ? `Kurang ${outOfTownShortageQty} item lagi untuk minimal ${formatDozenQty(outOfTownMinQty)}. Boleh campur rasa.`
                    : `Minimal ${formatDozenQty(outOfTownMinQty)} terpenuhi.`}
                </p>
              </div>
            </div>
          )}

          {snapError && (
            <p className="mt-5 flex gap-3 rounded-[var(--radius-card)] border border-sand/40 p-4 text-sm leading-6 text-husk" role="alert">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-sand" aria-hidden="true" />
              {snapError}
            </p>
          )}

          <button type="button" onClick={handlePay} disabled={payDisabled} className="btn-sand mt-6 hidden min-h-14 w-full text-base disabled:cursor-not-allowed disabled:opacity-40 lg:inline-flex">
            {payLabel}
          </button>
          <p className="mt-3 text-center text-xs leading-5 text-husk">
            Pembayaran lewat Midtrans: QRIS, e-wallet, virtual account, atau kartu.
          </p>
        </aside>
      </div>

      {/* Bar bayar menempel di HP (menggantikan bottom bar) */}
      <div
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-roast/[0.97] lg:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="wrap flex h-[var(--mobile-bar-h)] items-center justify-between gap-4">
          <div>
            <p className="text-xs text-husk">Total bayar</p>
            <p className="font-semibold tabular-nums text-sand">{formatRupiah(grandTotal)}</p>
          </div>
          <button type="button" onClick={handlePay} disabled={payDisabled} className="btn-sand min-h-12 flex-1 disabled:cursor-not-allowed disabled:opacity-40 sm:flex-none sm:px-8">
            {payLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
