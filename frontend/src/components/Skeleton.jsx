import React from 'react';

export function MenuCardSkeleton() {
  return (
    <div className="flex flex-col border border-black/15 bg-[#fffbf2] p-5">
      <div className="skeleton-shimmer aspect-square border border-black/10" />
      <div className="mt-5 border-b border-black/15 pb-4">
        <div className="skeleton-shimmer h-3 w-24" />
        <div className="skeleton-shimmer mt-3 h-7 w-2/3" />
      </div>
      <div className="skeleton-shimmer mt-3 h-3 w-full" />
      <div className="skeleton-shimmer mt-2 h-3 w-4/5" />
    </div>
  );
}

export function EventCardSkeleton() {
  return (
    <div className="border border-black/15 bg-[#fffbf2] p-5">
      <div className="grid gap-6 md:grid-cols-[240px_1fr]">
        <div className="skeleton-shimmer min-h-[200px]" />
        <div className="space-y-3 py-2">
          <div className="skeleton-shimmer h-3 w-32" />
          <div className="skeleton-shimmer h-8 w-3/4" />
          <div className="skeleton-shimmer h-3 w-full" />
          <div className="skeleton-shimmer h-3 w-2/3" />
        </div>
      </div>
    </div>
  );
}
