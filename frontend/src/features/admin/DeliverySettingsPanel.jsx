import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { getAdminDeliverySettings, updateAdminDeliverySettings } from '../../api/orders.js';
import { normalizeError } from '../../api/client.js';
import { formatDozenHint } from '../../lib/format.js';
import ErrorMessage from '../../components/ErrorMessage.jsx';
import toast from 'react-hot-toast';
import SettingRow, { Switch } from './settings/SettingRow.jsx';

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
      <div aria-busy="true" className="space-y-px">
        <span className="sr-only">Memuat pengaturan pengiriman...</span>
        <div className="skeleton-night h-24 rounded-sm" />
        <div className="skeleton-night h-24 rounded-sm" />
      </div>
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

  const field = (id, label, key, props, hint) => (
    <div className="min-w-0">
      <label htmlFor={id} className="adm-label mb-1.5">
        {label}
      </label>
      <input
        id={id}
        type="number"
        value={formValues[key]}
        onChange={(e) => setFormValues((prev) => ({ ...prev, [key]: e.target.value }))}
        className="adm-input tabular-nums"
        {...props}
      />
      {hint && <p className="mt-1 text-xs text-husk">{hint}</p>}
    </div>
  );

  return (
    <form onSubmit={handleSaveRates} aria-label="Layanan antar">
      {dbWarning && (
        <p role="status" className="mb-2 flex items-start gap-2 border-l-2 border-bara py-1 pl-3 text-sm text-bara">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Perubahan aktif sampai server restart: tabel <code>store_settings</code> belum ada di Supabase. Jalankan
            migrasi di <code>docs/schema.sql</code>.
          </span>
        </p>
      )}

      <SettingRow
        title="Himar Delivery"
        description="Antar di area Garut. Signature dihitung 2× untuk minimum."
        control={
          <Switch
            checked={settings.delivery_enabled}
            label="Himar Delivery"
            disabled={togglingKey === 'delivery_enabled'}
            onToggle={() => handleToggle('delivery_enabled', 'Himar Delivery')}
          />
        }
      >
        <div className="grid max-w-md grid-cols-2 gap-3">
          {field('setting-delivery-min', 'Minimum (Rp)', 'delivery_min_order', { min: 0, step: 1000 })}
          {field('setting-delivery-fee', 'Ongkir (Rp)', 'delivery_fee', { min: 0, step: 1000 })}
        </div>
      </SettingRow>

      <SettingRow
        title="Order luar kota"
        description="Khusus menu Signature, dikirim lewat ekspedisi."
        control={
          <Switch
            checked={settings.out_of_town_enabled}
            label="Order luar kota"
            disabled={togglingKey === 'out_of_town_enabled'}
            onToggle={() => handleToggle('out_of_town_enabled', 'Order luar kota')}
          />
        }
      >
        <div className="grid max-w-md grid-cols-2 gap-3">
          {field('setting-oot-min', 'Minimum (item)', 'out_of_town_min_qty', { min: 1, max: 1000, step: 1 }, formatDozenHint(formValues.out_of_town_min_qty))}
          {field('setting-oot-fee', 'Ongkir (Rp)', 'out_of_town_fee', { min: 0, step: 1000 })}
        </div>
      </SettingRow>

      <div className="flex justify-end pt-4">
        <button type="submit" disabled={savingRates} className="adm-btn-primary">
          {savingRates ? 'Menyimpan...' : 'Simpan minimum & ongkir'}
        </button>
      </div>
    </form>
  );
}
