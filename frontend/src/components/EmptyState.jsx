import React from 'react';

export default function EmptyState({ title = 'Belum ada data', description, action }) {
  return (
    <div className="rounded-[var(--radius-sheet)] border border-dashed border-line-strong px-6 py-14 text-center">
      <p className="headline text-2xl">{title}</p>
      {description && <p className="mx-auto mt-3 max-w-md text-husk">{description}</p>}
      {action && <div className="mt-6 flex justify-center">{action}</div>}
    </div>
  );
}
