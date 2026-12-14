import React, { useCallback, useEffect, useState } from 'react';
import { Globe, Save, SlidersHorizontal, Truck, AlertCircle } from 'lucide-react';
import { getAdminDeliverySettings, updateAdminDeliverySettings } from '../../api/orders.js';
import { normalizeError } from '../../api/client.js';
import { formatDozenHint, formatDozenQty, formatRupiah } from '../../lib/format.js';
import ErrorMessage from '../../components/ErrorMessage.jsx';
import toast from 'react-hot-toast';

const inputClass =
  'mt-2 min-h-12 w-full rounded-2xl border border-line-strong bg-roast px-4 text-base tabular-nums text-foam transition-colors focus:border-sand sm:text-sm';

export default function DeliverySettingsPanel() {
  const [settings, setSettings] = useState(null);
  const [formValues, setFormValues] = useState({
    delivery_min_order: '30000',
    delivery_fee: '8000',
    out_of_town_min_qty: '36',
    out_of_town_fee: '25000',
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [togglingKey, setTogglingKey] = useState(null);
  const [savingRates, setSavingRates] = useState(false);
  const [showRates, setShowRates] = useState(false);
  const [dbWarning, setDbWarning] = useState(false);

  const syncForm = (data) => {
    setFormValues({
      delivery_min_order: String(data.delivery_min_order ?? 30000),
      delivery_fee: String(data.delivery_fee ?? 8000),
      out_of_town_min_qty: String(data.out_of_town_min_qty ?? 36),
      out_of_town_fee: String(data.out_of_town_fee ?? 25000),
    });
  };

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getAdminDeliverySettings();
      setSettings(data);
      syncForm(data);
    } catch (err) {
      setError(normalizeError(err).message || 'Gagal memuat pengaturan pengiriman');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handleToggle = async (field, label) => {
    if (!settings || togglingKey) return;
    const nextValue = !settings[field];
    setTogglingKey(field);
    try {
      const updated = await updateAdminDeliverySettings({ [field]: nextValue });
      setSettings(updated);
      setDbWarning(updated.persisted_in_db === false);
      toast.success(`${label} ${nextValue ? 'diaktifkan' : 'dinonaktifkan'}`);
    } catch (err) {
      toast.error(normalizeError(err).message || 'Gagal mengubah status layanan');
    } finally {
      setTogglingKey(null);
    }
  };

  const handleSaveRates = async (event) => {
    event.preventDefault();
    if (savingRates) return;

    const payload = {
      delivery_min_order: Number(formValues.delivery_min_order),
      delivery_fee: Number(formValues.delivery_fee),
      out_of_town_min_qty: Number(formValues.out_of_town_min_qty),
      out_of_town_fee: Number(formValues.out_of_town_fee),
    };

    if (
      !Number.isInteger(payload.delivery_min_order) ||
      payload.delivery_min_order < 0 ||
      !Number.isInteger(payload.delivery_fee) ||
      payload.delivery_fee < 0 ||
      !Number.isInteger(payload.out_of_town_fee) ||
      payload.out_of_town_fee < 0
    ) {
      toast.error('Nominal ongkir dan minimal Himar Delivery harus angka bulat 0 atau lebih');
      return;
    }

    if (
      !Number.isInteger(payload.out_of_town_min_qty) ||
      payload.out_of_town_min_qty < 1 ||
      payload.out_of_town_min_qty > 1000
    ) {
      toast.error('Minimal order luar kota harus angka bulat 1 sampai 1000 item');
      return;
    }

    setSavingRates(true);
    try {
      const updated = await updateAdminDeliverySettings(payload);
      setSettings(updated);
      syncForm(updated);
      setDbWarning(updated.persisted_in_db === false);
      toast.success('Tarif dan minimal order berhasil disimpan');
    } catch (err) {
      toast.error(normalizeError(err).message || 'Gagal menyimpan tarif pengiriman');
    } finally {
      setSavingRates(false);
    }
  };

  if (loading) {
    return (
      <section
        aria-label="Kontrol layanan pengiriman"
        className="rounded-[var(--radius-card)] border border-line bg-crema p-5 sm:p-6"
        aria-busy="true"
      >
        <span className="sr-only">Memuat pengaturan pengiriman...</span>
        <div className="skeleton-night h-6 w-56 rounded-full" />
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <div className="skeleton-night h-24 rounded-2xl" />
          <div className="skeleton-night h-24 rounded-2xl" />
        </div>
      </section>
    );
  }

  if (error || !settings) {
    return (
      <ErrorMessage
        tone="night"
        message={error || 'Pengaturan pengiriman tidak dapat dimuat.'}
        onRetry={loadSettings}
      />
    );
  }

  return (
    <section
      aria-label="Kontrol layanan pengiriman"
      className="rounded-[var(--radius-card)] border border-line bg-crema p-5 sm:p-6"
    >
      <div className="flex flex-col gap-4 border-b border-line pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="headline text-xl sm:text-2xl">Layanan pengiriman</h2>
          <p className="mt-1.5 text-sm leading-6 text-husk">
            Buka atau tutup layanan antar dan sesuaikan minimum pesanan maupun ongkir.
          </p>
        </div>

        <button
          type="button"
          aria-expanded={showRates}
          onClick={() => setShowRates((prev) => !prev)}
          className="btn-ghost min-h-11 w-fit shrink-0 whitespace-nowrap px-4 text-sm"
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          {showRates ? 'Tutup tarif & minimum' : 'Atur minimum & ongkir'}
        </button>
      </div>

      {dbWarning && (
        <div
          role="status"
          className="mt-4 flex items-start gap-3 rounded-2xl border border-sand/45 bg-roast p-4 text-xs leading-5 text-sand"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Perubahan sudah aktif di server saat ini, tetapi tabel <code>store_settings</code> belum ada di Supabase.
            Jalankan migrasi di <code>docs/schema.sql</code> supaya pengaturan tetap tersimpan setelah restart.
          </span>
        </div>
      )}

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <div className="flex items-start justify-between gap-4 rounded-2xl border border-line bg-roast p-4 sm:p-5">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Truck className="h-4 w-4 shrink-0 text-sand" aria-hidden="true" />
              <p className="text-sm font-semibold text-foam">Himar Delivery (area Garut)</p>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                  settings.delivery_enabled
                    ? 'border-facet/35 bg-facet/15 text-facet'
                    : 'border-sand/35 bg-sand/15 text-sand'
                }`}
              >
                {settings.delivery_enabled ? 'Aktif' : 'Nonaktif'}
              </span>
            </div>
            <p className="text-xs leading-5 text-husk">
              Min. {formatRupiah(settings.delivery_min_order)} (Signature dihitung 2×) · Ongkir{' '}
              {formatRupiah(settings.delivery_fee)}
            </p>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={settings.delivery_enabled}
            aria-label="Aktifkan Himar Delivery"
            disabled={togglingKey === 'delivery_enabled'}
            onClick={() => handleToggle('delivery_enabled', 'Himar Delivery')}
            className="inline-flex min-h-11 shrink-0 items-center px-1 disabled:opacity-45"
          >
            <span
              className={`relative inline-flex h-7 w-13 items-center rounded-full border transition-colors duration-200 ${
                settings.delivery_enabled
                  ? 'border-sand bg-sand'
                  : 'border-line-strong bg-crema-high'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 rounded-full bg-roast transition-transform duration-200 ${
                  settings.delivery_enabled ? 'translate-x-7' : 'translate-x-1'
                }`}
              />
            </span>
          </button>
        </div>

        <div className="flex items-start justify-between gap-4 rounded-2xl border border-line bg-roast p-4 sm:p-5">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Globe className="h-4 w-4 shrink-0 text-facet" aria-hidden="true" />
              <p className="text-sm font-semibold text-foam">Order luar kota</p>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                  settings.out_of_town_enabled
                    ? 'border-facet/35 bg-facet/15 text-facet'
                    : 'border-sand/35 bg-sand/15 text-sand'
                }`}
              >
                {settings.out_of_town_enabled ? 'Aktif' : 'Nonaktif'}
              </span>
            </div>
            <p className="text-xs leading-5 text-husk">
              Khusus Signature, min. {formatDozenQty(settings.out_of_town_min_qty ?? 36)} · Ongkir{' '}
              {formatRupiah(settings.out_of_town_fee)}
            </p>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={settings.out_of_town_enabled}
            aria-label="Aktifkan Order luar kota"
            disabled={togglingKey === 'out_of_town_enabled'}
            onClick={() => handleToggle('out_of_town_enabled', 'Order luar kota')}
            className="inline-flex min-h-11 shrink-0 items-center px-1 disabled:opacity-45"
          >
            <span
              className={`relative inline-flex h-7 w-13 items-center rounded-full border transition-colors duration-200 ${
                settings.out_of_town_enabled
                  ? 'border-sand bg-sand'
                  : 'border-line-strong bg-crema-high'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 rounded-full bg-roast transition-transform duration-200 ${
                  settings.out_of_town_enabled ? 'translate-x-7' : 'translate-x-1'
                }`}
              />
            </span>
          </button>
        </div>
      </div>

      {showRates && (
        <form
          onSubmit={handleSaveRates}
          className="mt-5 grid gap-4 border-t border-line pt-5 sm:grid-cols-2 lg:grid-cols-4"
        >
          <div>
            <label htmlFor="setting-delivery-min" className="block text-xs font-semibold text-foam">
              Min. Himar Delivery (Rp)
            </label>
            <input
              id="setting-delivery-min"
              type="number"
              min="0"
              step="1000"
              value={formValues.delivery_min_order}
              onChange={(e) =>
                setFormValues((prev) => ({ ...prev, delivery_min_order: e.target.value }))
              }
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="setting-delivery-fee" className="block text-xs font-semibold text-foam">
              Ongkir Himar Delivery (Rp)
            </label>
            <input
              id="setting-delivery-fee"
              type="number"
              min="0"
              step="1000"
              value={formValues.delivery_fee}
              onChange={(e) =>
                setFormValues((prev) => ({ ...prev, delivery_fee: e.target.value }))
              }
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="setting-oot-min" className="block text-xs font-semibold text-foam">
              Min. order luar kota (item)
            </label>
            <input
              id="setting-oot-min"
              type="number"
              min="1"
              max="1000"
              step="1"
              value={formValues.out_of_town_min_qty}
              onChange={(e) =>
                setFormValues((prev) => ({ ...prev, out_of_town_min_qty: e.target.value }))
              }
              className={inputClass}
            />
            <p className="mt-1.5 text-xs text-husk">
              {formatDozenHint(formValues.out_of_town_min_qty)}
            </p>
          </div>

          <div>
            <label htmlFor="setting-oot-fee" className="block text-xs font-semibold text-foam">
              Ongkir order luar kota (Rp)
            </label>
            <input
              id="setting-oot-fee"
              type="number"
              min="0"
              step="1000"
              value={formValues.out_of_town_fee}
              onChange={(e) =>
                setFormValues((prev) => ({ ...prev, out_of_town_fee: e.target.value }))
              }
              className={inputClass}
            />
          </div>

          <div className="flex justify-end sm:col-span-2 lg:col-span-4">
            <button
              type="submit"
              disabled={savingRates}
              className="btn-sand min-h-11 px-6 text-sm disabled:opacity-45"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              {savingRates ? 'Menyimpan...' : 'Simpan tarif & minimum'}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
