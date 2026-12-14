import React from 'react';

// Satu baris pengaturan: judul + keterangan satu baris di kiri, isian di tengah, sakelar di kanan.
export default function SettingRow({ title, description, children, control }) {
  return (
    <div className="grid gap-3 border-b border-line py-4 md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)_auto] md:items-start md:gap-6">
      <div className="flex items-start justify-between gap-4 md:block">
        <div className="min-w-0">
          <h3 className="text-[0.9375rem] font-semibold text-foam">{title}</h3>
          {description && <p className="mt-0.5 text-sm leading-snug text-husk">{description}</p>}
        </div>
        <div className="shrink-0 md:hidden">{control}</div>
      </div>
      <div className="min-w-0">{children}</div>
      <div className="hidden md:block md:pt-0.5">{control}</div>
    </div>
  );
}

export function Switch({ checked, onToggle, label, disabled }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={Boolean(checked)}
      aria-label={label}
      disabled={disabled}
      onClick={onToggle}
      className="adm-switch"
    />
  );
}
