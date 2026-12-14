import React, { useEffect, useState } from 'react';
import { ExternalLink, RefreshCw } from 'lucide-react';
import AdminLayout from '../../features/admin/AdminLayout.jsx';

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
      actions={
        dashboardUrl && (
          <>
            <button
              type="button"
              onClick={() => setReloadKey((k) => k + 1)}
              className="adm-icon-btn"
              aria-label="Muat ulang dasbor"
              title="Muat ulang"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
            </button>
            <a href={dashboardUrl} target="_blank" rel="noopener noreferrer" className="adm-btn">
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              Buka di tab baru
            </a>
          </>
        )
      }
    >
      {dashboardUrl ? (
        <section aria-label="Dasbor Streamlit" className="overflow-hidden rounded-lg border border-line">
          <iframe
            key={reloadKey}
            src={embedUrl}
            title="Dasbor penjualan Himar Coffee"
            width="100%"
            height="800"
            loading="lazy"
            className="block h-[calc(100dvh-10rem)] min-h-[32rem] w-full border-0 bg-roast"
          />
        </section>
      ) : (
        <section className="border-y border-line py-14 text-center">
          <h2 className="font-semibold text-foam">Dasbor belum disambungkan</h2>
          <p className="mt-1 text-sm text-husk">
            Isi <code>VITE_DASHBOARD_URL</code> di <code>frontend/.env</code>, lalu build ulang frontend.
          </p>
        </section>
      )}
    </AdminLayout>
  );
}
