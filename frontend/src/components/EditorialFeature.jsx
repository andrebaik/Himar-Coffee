import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import ImageWithFallback from './ImageWithFallback.jsx';

export default function EditorialFeature({
  indexLabel,
  label,
  title,
  description,
  meta,
  imageSrc,
  imageAlt,
  actionLabel = 'Lihat detail',
  onAction,
  reverse = false,
  tone = 'paper',
}) {
  const isDark = tone === 'dark';

  return (
    <article
      className={`group grid overflow-hidden border transition-all duration-500 ease-[var(--ease-out-quart)] hover:-translate-y-1 hover:shadow-[0_22px_50px_rgba(26,17,12,0.1)] ${
        isDark
          ? 'border-[#f3ece0]/15 bg-[#1a110c] text-[#fbf7f0]'
          : 'border-[#1a110c]/15 bg-[#fbf7f0] text-[#1a110c] hover:border-[#1a110c]/30'
      } ${reverse ? 'md:grid-cols-[0.92fr_1.35fr]' : 'md:grid-cols-[1.35fr_0.92fr]'}`}
    >
      <div
        onClick={onAction}
        className={`relative min-h-[21rem] cursor-pointer overflow-hidden bg-[#e6dac6] md:min-h-[34rem] ${
          reverse ? 'md:order-2' : ''
        }`}
      >
        <ImageWithFallback
          src={imageSrc}
          alt={imageAlt || title}
          aspectRatio="aspect-[4/3] md:aspect-auto md:h-full"
          className="h-full transition-transform duration-1000 ease-[var(--ease-out-expo)] group-hover:scale-[1.045]"
        />
        <span
          className={`absolute left-0 top-6 px-4 py-1.5 text-[0.65rem] font-bold uppercase tracking-[0.2em] ${
            isDark ? 'bg-[#b5451d] text-[#fbf7f0]' : 'bg-[#1a110c] text-[#fbf7f0]'
          }`}
        >
          {label}
        </span>
      </div>

      <div
        className={`flex flex-col justify-between gap-12 p-8 md:p-12 lg:p-16 ${
          reverse ? 'md:order-1' : ''
        }`}
      >
        <div className="space-y-6">
          <div className="flex items-center justify-between border-b border-current/15 pb-4">
            <span
              className={`text-[0.68rem] font-bold uppercase tracking-[0.2em] ${
                isDark ? 'text-[#e08b65]' : 'text-[#b5451d]'
              }`}
            >
              {indexLabel || 'Signature'}
            </span>
            <span
              className={`text-[0.68rem] font-semibold uppercase tracking-[0.16em] ${
                isDark ? 'text-[#f3ece0]/55' : 'text-[#594d44]'
              }`}
            >
              Himar Garut
            </span>
          </div>

          <h3 className="max-w-md text-4xl font-medium leading-[0.94] tracking-[-0.04em] md:text-5xl lg:text-[3.5rem]">
            {title}
          </h3>

          <p
            className={`max-w-md text-sm leading-7 md:text-base md:leading-8 ${
              isDark ? 'text-[#f3ece0]/74' : 'text-[#594d44]'
            }`}
          >
            {description}
          </p>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-6 border-t border-current/15 pt-6">
          {meta && (
            <div>
              <p
                className={`text-[0.62rem] font-bold uppercase tracking-[0.18em] ${
                  isDark ? 'text-[#f3ece0]/50' : 'text-[#594d44]'
                }`}
              >
                Mulai dari
              </p>
              <p
                className={`mt-1 font-serif text-2xl font-medium md:text-3xl ${
                  isDark ? 'text-[#fbf7f0]' : 'text-[#b5451d]'
                }`}
              >
                {meta}
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={onAction}
            className={`inline-flex min-h-11 items-center gap-2.5 border-b pb-1.5 text-xs font-bold uppercase tracking-[0.16em] transition-all duration-300 ease-[var(--ease-out-quart)] hover:gap-4 ${
              isDark
                ? 'border-[#e08b65] text-[#fbf7f0] hover:text-[#e08b65]'
                : 'border-[#1a110c] text-[#1a110c] hover:border-[#b5451d] hover:text-[#b5451d]'
            }`}
          >
            {actionLabel}
            <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1" aria-hidden="true" />
          </button>
        </div>
      </div>
    </article>
  );
}
