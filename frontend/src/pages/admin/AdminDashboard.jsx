import React from 'react';
import { BarChart3, ExternalLink } from 'lucide-react';
import AdminLayout from '../../features/admin/AdminLayout.jsx';

export default function AdminDashboard() {
  const dashboardUrl = import.meta.env.VITE_DASHBOARD_URL;

  return (
    <AdminLayout title="Dasbor penjualan">
      <div className="space-y-6">
        <section>
          <p className="max-w-2xl text-sm leading-7 text-muted">
            Buka ringkasan penjualan dan pola menu yang membantu kamu menyiapkan operasional
            kedai.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-medium text-espresso-soft">
              <BarChart3 className="h-3.5 w-3.5 text-terracotta" aria-hidden="true" />
              Ringkasan penjualan
            </span>
          </div>
        </section>

        {dashboardUrl ? (
          <div className="card overflow-hidden">
            <div className="flex flex-col gap-4 border-b border-line bg-cream/60 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sage/12 text-sage">
                  <BarChart3 className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[0.6rem] font-semibold uppercase tracking-[0.16em] text-sage">
                    Data penjualan
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-espresso">
                    Dashboard Streamlit terhubung
                  </p>
                </div>
              </div>
              <a
                href={dashboardUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-outline w-full sm:w-auto"
              >
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
                Buka di tab baru
              </a>
            </div>
            <iframe
              src={dashboardUrl}
              title="Dasbor penjualan Himar Coffee"
              loading="lazy"
              className="h-[min(75vh,52rem)] w-full border-0 bg-surface"
            />
          </div>
        ) : (
          <div className="card mx-auto flex max-w-xl flex-col items-center px-6 py-16 text-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-cream-deep">
              <BarChart3 className="h-7 w-7 text-terracotta" aria-hidden="true" />
            </span>
            <h2 className="mt-5 font-display text-3xl leading-none text-espresso">
              Dasbor belum dikonfigurasi
            </h2>
            <p className="mt-4 max-w-md text-sm leading-7 text-muted">
              Isi{' '}
              <code className="rounded-md bg-cream-deep px-1.5 py-0.5 text-xs text-terracotta-dark">
                VITE_DASHBOARD_URL
              </code>{' '}
              lalu build ulang frontend untuk menampilkan dashboard Streamlit di sini.
            </p>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
