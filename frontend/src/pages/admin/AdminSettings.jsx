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
        <h2 id="settings-layanan" className="text-base font-semibold text-foam">
          Layanan
        </h2>
        <div className="adm-panel mt-3 px-4 md:px-5">
          <DineInSetting />
          <DeliverySettingsPanel />
        </div>
      </section>
    </AdminLayout>
  );
}
