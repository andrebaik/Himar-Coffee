import React, { useEffect, useState } from 'react';
import { ExternalLink, RefreshCw } from 'lucide-react';
import AdminLayout from '../../features/admin/AdminLayout.jsx';
import DeliverySettingsPanel from '../../features/admin/DeliverySettingsPanel.jsx';
import EmptyState from '../../components/EmptyState.jsx';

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

  useEffect(() => {
    document.title = 'Dasbor penjualan | Himar';
  }, []);

  return (
    <AdminLayout
      title="Dasbor penjualan"
      description="Pantau ringkasan penjualan dan tren menu untuk membantu perencanaan operasional kedai."
    >
      <div className="space-y-6">
        <DeliverySettingsPanel />

        {dashboardUrl ? (
          <section
            aria-label="Dasbor Streamlit"
            className="overflow-hidden rounded-[var(--radius-sheet)] border border-line bg-crema"
          >
            <div className="flex flex-col gap-4 border-b border-line bg-crema-high/45 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="inline-flex items-center gap-2 text-sm font-semibold text-foam">
                  <span aria-hidden="true" className="h-1.5 w-1.5 rotate-45 bg-facet" />
                  Data penjualan Streamlit
                </p>
                <p className="mt-1 truncate text-xs text-husk">{dashboardUrl}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setReloadKey((k) => k + 1)}
                  className="btn-ghost min-h-11 px-4 text-xs"
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  Muat ulang
                </button>
                <a
                  href={dashboardUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-sand min-h-11 px-4 text-xs"
                >
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  Buka di tab baru
                </a>
              </div>
            </div>
            <iframe
              key={reloadKey}
              src={embedUrl}
              title="Dasbor penjualan Himar Coffee"
              width="100%"
              height="800"
              loading="lazy"
              className="block h-[min(78vh,54rem)] w-full border-0 bg-roast"
            />
          </section>
        ) : (
          <EmptyState
            title="Dasbor belum dikonfigurasi"
            description="Isi VITE_DASHBOARD_URL lalu build ulang frontend untuk menampilkan dasbor Streamlit di halaman ini."
          />
        )}
      </div>
    </AdminLayout>
  );
}
