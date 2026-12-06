import React, { useState } from 'react';
import { Coffee } from 'lucide-react';

export default function ImageWithFallback({
  src,
  alt = 'Himar Coffee',
  className = '',
  aspectRatio = 'aspect-[4/3]',
  fallbackLabel = 'Gambar belum tersedia',
}) {
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    return (
      <div
        className={`${aspectRatio} flex w-full flex-col items-center justify-center bg-gradient-to-br from-cream-deep via-cream to-cream-deep text-espresso/50 ${className}`}
      >
        <Coffee className="mb-2 h-8 w-8 text-terracotta/70" aria-hidden="true" />
        <span className="px-4 text-center text-[0.64rem] font-semibold uppercase tracking-[0.16em]">
          {fallbackLabel}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => setHasError(true)}
      className={`${aspectRatio} w-full object-cover ${className}`}
    />
  );
}
