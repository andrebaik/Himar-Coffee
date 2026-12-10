import React from 'react';

export function MenuCardSkeleton() {
  return (
    <div className="flex flex-col">
      <div className="skeleton-shimmer aspect-[4/5] border border-[#d3c3ad]" />
      <div className="mt-5 border-b border-[#d3c3ad] pb-4">
        <div className="skeleton-shimmer h-3 w-20" />
        <div className="skeleton-shimmer mt-3 h-7 w-2/3" />
      </div>
      <div className="skeleton-shimmer mt-3 h-3 w-full" />
      <div className="skeleton-shimmer mt-2 h-3 w-4/5" />
    </div>
  );
}

export function EventCardSkeleton() {
  return (
    <div className="border border-[#d3c3ad] bg-[#fbf7f0]">
      <div className="skeleton-shimmer aspect-[4/3]" />
      <div className="space-y-3 p-7">
        <div className="skeleton-shimmer h-3 w-28" />
        <div className="skeleton-shimmer h-7 w-4/5" />
        <div className="skeleton-shimmer h-3 w-full" />
        <div className="skeleton-shimmer h-3 w-3/4" />
      </div>
    </div>
  );
}
