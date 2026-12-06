import React from 'react';

export function MenuCardSkeleton() {
  return (
    <div className="card overflow-hidden">
      <div className="shimmer aspect-[4/3] w-full" />
      <div className="p-5">
        <div className="flex items-center justify-between gap-4">
          <div className="shimmer h-3 w-20 rounded-full" />
          <div className="shimmer h-6 w-16 rounded-full" />
        </div>
        <div className="shimmer mt-3 h-6 w-2/3 rounded-full" />
        <div className="shimmer mt-3 h-3 w-full rounded-full" />
        <div className="shimmer mt-2 h-3 w-4/5 rounded-full" />
        <div className="mt-6 flex items-center justify-between">
          <div className="shimmer h-3 w-16 rounded-full" />
          <div className="shimmer h-10 w-10 rounded-full" />
        </div>
      </div>
    </div>
  );
}

export function EventCardSkeleton() {
  return (
    <div className="card overflow-hidden">
      <div className="shimmer aspect-[16/10] w-full" />
      <div className="space-y-3 p-6">
        <div className="shimmer h-5 w-28 rounded-full" />
        <div className="shimmer h-7 w-4/5 rounded-full" />
        <div className="shimmer h-3 w-full rounded-full" />
        <div className="shimmer h-3 w-3/4 rounded-full" />
      </div>
    </div>
  );
}
