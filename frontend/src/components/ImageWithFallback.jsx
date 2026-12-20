import React, { useCallback, useEffect, useState } from 'react';
import { Coffee } from 'lucide-react';

export default function ImageWithFallback({
  src,
  alt = 'Himar Coffee',
  className = '',
  aspectRatio = 'aspect-4/3',
  fallbackLabel = 'Gambar belum tersedia',
  tone = 'legacy',
  rounded = '',
  preserveAspect = false,
}) {
  const night = tone === 'night';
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
        className={`${aspectRatio} ${rounded} flex w-full flex-col items-center justify-center ${
          night ? 'bg-crema text-husk' : 'border border-[#d3c3ad] bg-[#e6dac6] text-[#1a110c]/55'
        } ${className}`}
      >
        <Coffee className={`mb-2 h-8 w-8 ${night ? 'text-sand/40' : 'text-[#b5451d]/70'}`} aria-hidden="true" />
        <span className={`px-4 text-center ${night ? 'text-sm' : 'text-[0.68rem] font-semibold uppercase tracking-[0.14em]'}`}>
          {fallbackLabel}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`relative w-full overflow-hidden ${rounded} ${night ? 'bg-crema' : 'bg-[#e6dac6]'} ${
        // preserveAspect: bingkai mengikuti rasio asli gambar (tidak ada crop).
        // Saat gambar belum termuat, pakai aspectRatio sebagai placeholder skeleton.
        preserveAspect ? (isLoaded ? '' : aspectRatio) : aspectRatio
      }`}
    >
      {!isLoaded && !preserveAspect && <div className={`${night ? 'skeleton-night' : 'skeleton-shimmer'} absolute inset-0`} aria-hidden="true" />}
      <img
        ref={handleImgRef}
        src={src}
        alt={alt}
        loading="lazy"
        onLoad={() => setIsLoaded(true)}
        onError={() => setHasError(true)}
        className={
          preserveAspect
            ? `block h-auto w-full transition-opacity duration-700 ease-[var(--ease-out-expo)] ${
                isLoaded ? 'opacity-100' : 'opacity-0'
              } ${className}`
            : `h-full w-full object-cover transition-[opacity,transform] duration-700 ease-[var(--ease-out-expo)] ${
                isLoaded ? 'opacity-100' : 'scale-[1.025] opacity-0'
              } ${className}`
        }
      />
    </div>
  );
}
