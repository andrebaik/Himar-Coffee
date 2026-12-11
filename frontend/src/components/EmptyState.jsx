import React from 'react';
import { Coffee } from 'lucide-react';

export default function EmptyState({
  title = 'Belum ada data',
  description = 'Belum ada data untuk ditampilkan saat ini.',
  icon: Icon = Coffee,
  action,
}) {
  return (
    <div className="craft-ui-layer mx-auto my-8 max-w-xl border border-black bg-[#fffbf2] px-6 py-14 text-center">
      <Icon className="mx-auto mb-5 h-8 w-8 text-[#8b6843]" aria-hidden="true" />
      <h3
        className="text-3xl uppercase leading-none tracking-[0.04em] text-black"
        style={{ fontFamily: 'var(--craft-font-display)' }}
      >
        {title}
      </h3>
      <p className="mx-auto mt-4 max-w-md text-sm leading-7 text-[#444444]">{description}</p>
      {action && <div className="mt-6 flex justify-center">{action}</div>}
    </div>
  );
}
