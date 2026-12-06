import React from 'react';
import { Coffee } from 'lucide-react';

export default function EmptyState({
  title = 'Belum ada data',
  description = 'Belum ada data untuk ditampilkan saat ini.',
  icon: Icon = Coffee,
  action,
}) {
  return (
    <div className="mx-auto my-8 flex max-w-xl flex-col items-center rounded-[1.75rem] border border-dashed border-line bg-surface/60 px-6 py-14 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-cream-deep">
        <Icon className="h-7 w-7 text-terracotta" aria-hidden="true" />
      </span>
      <h3 className="mt-5 font-display text-2xl text-espresso md:text-3xl">{title}</h3>
      <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-muted">{description}</p>
      {action && <div className="mt-6 flex justify-center">{action}</div>}
    </div>
  );
}
