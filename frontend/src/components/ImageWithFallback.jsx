import React, { useCallback, useEffect, useState } from 'react';
import { Coffee } from 'lucide-react';

export default function ImageWithFallback({
  src,
  alt = 'Himar Coffee',
  className = '',
  aspectRatio = 'aspect-4/3',
  fallbackLabel = 'Gambar belum tersedia',
  loading = 'lazy',
}) {
  const [hasError, setHasError] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    setHasError(false);
    setIsLoaded(false);
  }, [src]);

  const handleImgRef = useCallback((node) => {
    if (node && node.complete && node.naturalWidth > 0) {
      setIsLoaded(true);
    }
  }, []);

  if (!src || hasError) {
    return (
      <div
        className={`${aspectRatio} flex w-full flex-col items-center justify-center border border-black/15 bg-[#f3ecde] text-black/60 ${className}`}
      >
        <Coffee className="mb-2 h-7 w-7 text-[#8b6843]" aria-hidden="true" />
        <span className="px-3 text-center text-[0.65rem] font-semibold uppercase tracking-[0.14em]">
          {fallbackLabel}
        </span>
      </div>
    );
  }

  return (
    <div className={`relative w-full overflow-hidden bg-[#f3ecde] ${aspectRatio}`}>
      {!isLoaded && <div className="skeleton-shimmer absolute inset-0" aria-hidden="true" />}
      <img
        ref={handleImgRef}
        src={src}
        alt={alt}
        loading={loading}
        onLoad={() => setIsLoaded(true)}
        onError={() => setHasError(true)}
        className={`h-full w-full object-cover transition-[opacity,transform] duration-700 ease-[var(--ease-out-expo)] ${
          isLoaded ? 'opacity-100' : 'scale-[1.025] opacity-0'
        } ${className}`}
      />
    </div>
  );
}
