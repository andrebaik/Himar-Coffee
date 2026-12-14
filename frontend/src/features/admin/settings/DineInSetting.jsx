import React, { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { getAdminDeliverySettings, updateAdminDeliverySettings } from '../../../api/orders.js';
import { normalizeError } from '../../../api/client.js';
import SettingRow, { Switch } from './SettingRow.jsx';

// Sakelar "Pesan dari meja" (dipindah dari halaman Meja & QR, perilaku sama).
export default function DineInSetting() {
  const [enabled, setEnabled] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [toggling, setToggling] = useState(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    getAdminDeliverySettings()
      .then((settings) => {
        if (!mountedRef.current) return;
        setEnabled(settings.dine_in_enabled !== false);
        setLoaded(true);
      })
      .catch((err) => {
        if (mountedRef.current) toast.error(normalizeError(err).message || 'Gagal memuat sakelar pesan dari meja');
      });
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const handleToggle = async () => {
    if (toggling) return;
    const next = !enabled;
    setToggling(true);
    try {
      const updated = await updateAdminDeliverySettings({ dine_in_enabled: next });
      if (!mountedRef.current) return;
      setEnabled(updated?.dine_in_enabled !== undefined ? updated.dine_in_enabled !== false : next);
      toast.success(next ? 'Pesan dari meja dibuka' : 'Pesan dari meja ditutup');
    } catch (err) {
      toast.error(normalizeError(err).message || 'Gagal mengubah sakelar pesan dari meja');
    } finally {
      if (mountedRef.current) setToggling(false);
    }
  };

  return (
    <SettingRow
      title="Pesan dari meja"
      description="Matikan saat kedai tutup. QR tetap bisa dipindai, tetapi pelanggan tidak bisa memesan."
      control={<Switch checked={enabled} label="Pesan dari meja" disabled={!loaded || toggling} onToggle={handleToggle} />}
    />
  );
}
