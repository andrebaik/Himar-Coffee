import { supabaseAdmin } from '../config/supabase.js';
import { config } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

const SETTINGS_KEY = 'delivery';

let runtimeOverride = null;

export const resetSettingsCache = () => {
  runtimeOverride = null;
};

export const getDefaultSettings = () => ({
  delivery_enabled: config.DELIVERY_ENABLED,
  delivery_fee: config.DELIVERY_FEE,
  delivery_min_order: config.DELIVERY_MIN_ORDER,
  out_of_town_enabled: config.OUT_OF_TOWN_ENABLED,
  out_of_town_fee: config.OUT_OF_TOWN_FEE,
  out_of_town_min_qty: config.OUT_OF_TOWN_MIN_QTY,
  dine_in_enabled: config.DINE_IN_ENABLED,
});

const sanitizeSettings = (raw = {}) => {
  const defaults = getDefaultSettings();
  return {
    delivery_enabled:
      typeof raw.delivery_enabled === 'boolean' ? raw.delivery_enabled : defaults.delivery_enabled,
    delivery_fee: Number.isInteger(raw.delivery_fee) && raw.delivery_fee >= 0
      ? raw.delivery_fee
      : defaults.delivery_fee,
    delivery_min_order: Number.isInteger(raw.delivery_min_order) && raw.delivery_min_order >= 0
      ? raw.delivery_min_order
      : defaults.delivery_min_order,
    out_of_town_enabled:
      typeof raw.out_of_town_enabled === 'boolean'
        ? raw.out_of_town_enabled
        : defaults.out_of_town_enabled,
    out_of_town_fee: Number.isInteger(raw.out_of_town_fee) && raw.out_of_town_fee >= 0
      ? raw.out_of_town_fee
      : defaults.out_of_town_fee,
    out_of_town_min_qty:
      Number.isInteger(raw.out_of_town_min_qty) && raw.out_of_town_min_qty >= 1
        ? raw.out_of_town_min_qty
        : defaults.out_of_town_min_qty,
    dine_in_enabled:
      typeof raw.dine_in_enabled === 'boolean' ? raw.dine_in_enabled : defaults.dine_in_enabled,
  };
};

const isMissingTableError = (error) =>
  error && (error.code === '42P01' || error.code === 'PGRST205');

/**
 * Ambil pengaturan layanan pengiriman (Himar Delivery & Order Luar Kota).
 * Membaca dari tabel store_settings jika tersedia, atau fallback ke memori/env.
 */
export const getDeliverySettings = async () => {
  try {
    const { data, error } = await supabaseAdmin
      .from('store_settings')
      .select('value')
      .eq('key', SETTINGS_KEY)
      .maybeSingle();

    if (!error && data?.value) {
      const merged = sanitizeSettings({ ...getDefaultSettings(), ...data.value });
      runtimeOverride = merged;
      return merged;
    }

    if (error && !isMissingTableError(error)) {
      console.warn('[settingsService] Gagal membaca store_settings, gunakan fallback:', error.message);
    }
  } catch {
    // Fallback ke runtime/default jika query gagal
  }

  return sanitizeSettings({ ...getDefaultSettings(), ...(runtimeOverride || {}) });
};

/**
 * Perbarui pengaturan layanan pengiriman dari panel admin.
 */
export const updateDeliverySettings = async (patch) => {
  const current = await getDeliverySettings();
  const next = sanitizeSettings({ ...current, ...patch });

  runtimeOverride = next;

  const { error } = await supabaseAdmin.from('store_settings').upsert(
    {
      key: SETTINGS_KEY,
      value: next,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'key' }
  );

  if (isMissingTableError(error)) {
    return { ...next, persisted_in_db: false };
  }

  if (error) {
    throw new AppError('INTERNAL_ERROR', 500, 'Gagal menyimpan pengaturan pengiriman');
  }

  return { ...next, persisted_in_db: true };
};
