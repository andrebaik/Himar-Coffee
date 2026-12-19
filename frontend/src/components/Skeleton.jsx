import React from 'react';

export function MenuCardSkeleton() {
  return (
    <div>
      <div className="skeleton-night aspect-[4/5] rounded-[var(--radius-card)]" />
      <div className="skeleton-night mt-4 h-4 w-2/3 rounded-full" />
      <div className="skeleton-night mt-2 h-3 w-1/2 rounded-full" />
    </div>
  );
}

export function EventCardSkeleton() {
  return (
    <div className="grid grid-cols-[4.5rem_1fr] gap-5 border-b border-line py-6 sm:grid-cols-[6rem_1fr_10rem]">
      <div className="skeleton-night h-20 rounded-2xl" />
      <div className="space-y-3 py-1">
        <div className="skeleton-night h-6 w-3/4 rounded-full" />
        <div className="skeleton-night h-3 w-full rounded-full" />
        <div className="skeleton-night h-3 w-2/3 rounded-full" />
      </div>
      <div className="skeleton-night hidden aspect-[4/3] rounded-2xl sm:block" />
    </div>
  );
}
