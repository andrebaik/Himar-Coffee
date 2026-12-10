import React, { useCallback, useEffect, useState } from 'react';
import { Globe, Save, SlidersHorizontal, Truck, AlertCircle, RefreshCw } from 'lucide-react';
import { getAdminDeliverySettings, updateAdminDeliverySettings } from '../../api/orders.js';
import { normalizeError } from '../../api/client.js';
import { formatDozenHint, formatDozenQty, formatRupiah } from '../../lib/format.js';
import toast from 'react-hot-toast';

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
      toast.error('Nominal ongkir dan minimal Himar Delivery harus berupa angka bulat >= 0');
      return;
    }

    if (
      !Number.isInteger(payload.out_of_town_min_qty) ||
      payload.out_of_town_min_qty < 1 ||
      payload.out_of_town_min_qty > 1000
    ) {
      toast.error('Minimal Order Luar Kota harus berupa angka bulat 1–1000 item');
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
        className="border border-[#ded2c1] bg-[#fffdf8] p-5 md:p-6"
        aria-busy="true"
      >
        <div className="h-6 w-56 animate-pulse bg-[#eee5d8]" />
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="h-24 animate-pulse bg-[#eee5d8]" />
          <div className="h-24 animate-pulse bg-[#eee5d8]" />
        </div>
      </section>
    );
  }

  if (error || !settings) {
    return (
      <section
        aria-label="Kontrol layanan pengiriman"
        className="border border-[#b5532c] bg-[#fff8f3] p-5 text-sm text-[#8c3f25]"
      >
        <p className="font-semibold">{error || 'Pengaturan pengiriman tidak dapat dimuat.'}</p>
        <button
          type="button"
          onClick={loadSettings}
          className="mt-3 inline-flex min-h-10 items-center gap-2 bg-[#b5532c] px-4 text-xs font-bold uppercase tracking-[0.1em] text-white"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Coba lagi
        </button>
      </section>
    );
  }

  return (
    <section
      aria-label="Kontrol layanan pengiriman"
      className="border border-[#ded2c1] bg-[#fffdf8] p-5 md:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ded2c1] pb-4">
        <div>
          <p className="text-[0.65rem] font-bold uppercase tracking-[0.14em] text-[#4f6d52]">
            Kontrol Layanan Pengiriman
          </p>
          <h2 className="mt-1 font-serif text-2xl leading-none text-[#281a13]">
            Himar Delivery &amp; Order Luar Kota
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setShowRates((prev) => !prev)}
          className="inline-flex min-h-10 items-center gap-2 border border-[#281a13] px-3.5 text-xs font-bold uppercase tracking-[0.08em] text-[#281a13] transition hover:bg-[#281a13] hover:text-[#fffdf8]"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
          {showRates ? 'Tutup Tarif & Minimum' : 'Atur Minimum & Ongkir'}
        </button>
      </div>

      {dbWarning && (
        <div
          role="status"
          className="mt-4 flex items-start gap-2.5 border border-[#d9a441]/60 bg-[#fdf6e7] p-3 text-xs leading-5 text-[#8a6414]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Perubahan sudah aktif di server saat ini, namun tabel <code>store_settings</code> belum ada di Supabase.
            Jalankan migrasi di <code>docs/schema.sql</code> agar pengaturan tetap tersimpan permanen setelah server restart.
          </span>
        </div>
      )}

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        {/* Toggle Himar Delivery */}
        <div className="flex items-start justify-between gap-4 border border-[#ded2c1] bg-[#f7f2e9] p-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Truck className="h-4 w-4 text-[#b5532c]" aria-hidden="true" />
              <p className="text-sm font-bold text-[#281a13]">Himar Delivery (Area Garut)</p>
              <span
                className={`border px-2 py-0.5 text-[0.6rem] font-bold uppercase tracking-[0.1em] ${
                  settings.delivery_enabled
                    ? 'border-[#6f8f72]/60 bg-[#f2f6f2] text-[#3f5c42]'
                    : 'border-[#b5532c]/50 bg-[#fff8f3] text-[#8c3f25]'
                }`}
              >
                {settings.delivery_enabled ? 'Aktif' : 'Nonaktif'}
              </span>
            </div>
            <p className="text-xs leading-5 text-[#6b625b]">
              Min. {formatRupiah(settings.delivery_min_order)} (Signature dihitung 2×) · Ongkir{' '}
              {formatRupiah(settings.delivery_fee)}
            </p>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={settings.delivery_enabled}
            aria-label="Toggle Himar Delivery"
            disabled={togglingKey === 'delivery_enabled'}
            onClick={() => handleToggle('delivery_enabled', 'Himar Delivery')}
            className={`relative inline-flex h-7 w-13 shrink-0 items-center border transition-colors duration-200 disabled:opacity-50 ${
              settings.delivery_enabled
                ? 'border-[#4f6d52] bg-[#4f6d52]'
                : 'border-[#281a13]/40 bg-[#ded2c1]'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 bg-[#fffdf8] transition-transform duration-200 ${
                settings.delivery_enabled ? 'translate-x-7' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        {/* Toggle Order Luar Kota */}
        <div className="flex items-start justify-between gap-4 border border-[#ded2c1] bg-[#f7f2e9] p-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Globe className="h-4 w-4 text-[#4f6d52]" aria-hidden="true" />
              <p className="text-sm font-bold text-[#281a13]">Order Luar Kota</p>
              <span className="border border-[#281a13]/25 bg-[#fffdf8] px-1.5 py-0.5 text-[0.58rem] font-bold uppercase tracking-[0.08em] text-[#281a13]">
                Khusus Signature
              </span>
              <span
                className={`border px-2 py-0.5 text-[0.6rem] font-bold uppercase tracking-[0.1em] ${
                  settings.out_of_town_enabled
                    ? 'border-[#6f8f72]/60 bg-[#f2f6f2] text-[#3f5c42]'
                    : 'border-[#b5532c]/50 bg-[#fff8f3] text-[#8c3f25]'
                }`}
              >
                {settings.out_of_town_enabled ? 'Aktif' : 'Nonaktif'}
              </span>
            </div>
            <p className="text-xs leading-5 text-[#6b625b]">
              Min. {formatDozenQty(settings.out_of_town_min_qty ?? 36)} (gabungan Signature) · Ongkir{' '}
              {formatRupiah(settings.out_of_town_fee)}
            </p>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={settings.out_of_town_enabled}
            aria-label="Toggle Order Luar Kota"
            disabled={togglingKey === 'out_of_town_enabled'}
            onClick={() => handleToggle('out_of_town_enabled', 'Order Luar Kota')}
            className={`relative inline-flex h-7 w-13 shrink-0 items-center border transition-colors duration-200 disabled:opacity-50 ${
              settings.out_of_town_enabled
                ? 'border-[#4f6d52] bg-[#4f6d52]'
                : 'border-[#281a13]/40 bg-[#ded2c1]'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 bg-[#fffdf8] transition-transform duration-200 ${
                settings.out_of_town_enabled ? 'translate-x-7' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      </div>

      {showRates && (
        <form
          onSubmit={handleSaveRates}
          className="mt-5 grid gap-4 border-t border-[#ded2c1] pt-5 sm:grid-cols-2 lg:grid-cols-4"
        >
          <div>
            <label
              htmlFor="setting-delivery-min"
              className="block text-[0.65rem] font-bold uppercase tracking-[0.12em] text-[#281a13]"
            >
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
              className="mt-1.5 min-h-11 w-full border border-[#281a13] bg-[#fffdf8] px-3 text-sm focus:border-[#b5532c] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="setting-delivery-fee"
              className="block text-[0.65rem] font-bold uppercase tracking-[0.12em] text-[#281a13]"
            >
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
              className="mt-1.5 min-h-11 w-full border border-[#281a13] bg-[#fffdf8] px-3 text-sm focus:border-[#b5532c] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="setting-oot-min"
              className="block text-[0.65rem] font-bold uppercase tracking-[0.12em] text-[#281a13]"
            >
              Min. Order Luar Kota (Item)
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
              className="mt-1.5 min-h-11 w-full border border-[#281a13] bg-[#fffdf8] px-3 text-sm focus:border-[#b5532c] focus:outline-none"
            />
            <p className="mt-1 text-[0.68rem] text-[#6b625b]">
              {formatDozenHint(formValues.out_of_town_min_qty)}
            </p>
          </div>

          <div>
            <label
              htmlFor="setting-oot-fee"
              className="block text-[0.65rem] font-bold uppercase tracking-[0.12em] text-[#281a13]"
            >
              Ongkir Order Luar Kota (Rp)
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
              className="mt-1.5 min-h-11 w-full border border-[#281a13] bg-[#fffdf8] px-3 text-sm focus:border-[#b5532c] focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-4 flex justify-end">
            <button
              type="submit"
              disabled={savingRates}
              className="inline-flex min-h-11 items-center gap-2 bg-[#b5532c] px-5 text-xs font-bold uppercase tracking-[0.1em] text-white transition hover:bg-[#8c3f25] disabled:opacity-50"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              {savingRates ? 'Menyimpan…' : 'Simpan Tarif & Minimum'}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
