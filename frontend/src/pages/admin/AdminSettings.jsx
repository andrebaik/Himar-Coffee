import React, { useEffect } from 'react';
import AdminLayout from '../../features/admin/AdminLayout.jsx';
import DeliverySettingsPanel from '../../features/admin/DeliverySettingsPanel.jsx';
import DineInSetting from '../../features/admin/settings/DineInSetting.jsx';

export default function AdminSettings() {
  useEffect(() => {
    document.title = 'Pengaturan | Himar';
  }, []);

  return (
    <AdminLayout title="Pengaturan">
      <section aria-labelledby="settings-layanan" className="max-w-4xl">
        <h2 id="settings-layanan" className="border-b border-line-strong pb-2 text-base font-semibold text-foam">
          Layanan
        </h2>
        <DineInSetting />
        <DeliverySettingsPanel />
      </section>
    </AdminLayout>
  );
}
