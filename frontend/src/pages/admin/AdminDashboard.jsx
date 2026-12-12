import React, { useState } from 'react';
import { BarChart3, ExternalLink, RefreshCw } from 'lucide-react';
import AdminLayout from '../../features/admin/AdminLayout.jsx';
import DeliverySettingsPanel from '../../features/admin/DeliverySettingsPanel.jsx';

const buildEmbedUrl = (rawUrl) => {
  if (!rawUrl) return '';
  try {
    const parsed = new URL(rawUrl);
    if (parsed.hostname.endsWith('.streamlit.app') && !parsed.searchParams.has('embed')) {
      parsed.searchParams.set('embed', 'true');
    }
    return parsed.toString();
  } catch {
    return rawUrl;
  }
};

export default function AdminDashboard() {
  const dashboardUrl = import.meta.env.VITE_DASHBOARD_URL;
  const [reloadKey, setReloadKey] = useState(0);
  const embedUrl = buildEmbedUrl(dashboardUrl);

  return (
    <AdminLayout title="Dasbor penjualan">
      <div className="space-y-8">
        <div className="border-b border-line-strong pb-6">
          <p className="max-w-2xl text-sm leading-7 text-husk">Buka ringkasan penjualan dan pola menu yang membantu kamu menyiapkan operasional kedai.</p>
        </div>

        <DeliverySettingsPanel />

        {dashboardUrl ? (
          <div className="overflow-hidden border border-line-strong bg-crema">
            <div className="flex flex-col gap-4 border-b border-line-strong bg-crema-high px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div><p className="text-xs font-bold text-facet">Data penjualan</p><p className="mt-1 text-sm text-husk">Dashboard Streamlit terhubung ({dashboardUrl})</p></div>
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => setReloadKey((k) => k + 1)}
                  className="inline-flex min-h-11 items-center gap-2 text-xs font-bold text-foam transition hover:text-sand"
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  Muat ulang
                </button>
                <a href={dashboardUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 text-xs font-bold text-sand transition hover:text-sand"><ExternalLink className="h-4 w-4" aria-hidden="true" /> Buka di tab baru</a>
              </div>
            </div>
            <iframe key={reloadKey} src={embedUrl} title="Dasbor penjualan Himar Coffee" loading="lazy" className="h-[min(78vh,56rem)] w-full border-0" />
          </div>
        ) : (
          <div className="mx-auto max-w-xl border-y border-line-strong py-16 text-center">
            <BarChart3 className="mx-auto h-8 w-8 text-sand" aria-hidden="true" />
            <h2 className="mt-5 text-3xl leading-none">Dasbor belum dikonfigurasi</h2>
            <p className="mt-4 text-sm leading-7 text-husk">Isi <code className="bg-crema-high px-1.5 py-0.5 text-xs text-sand">VITE_DASHBOARD_URL</code> lalu build ulang frontend untuk menampilkan dashboard Streamlit di sini.</p>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
