import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import ImageWithFallback from './ImageWithFallback.jsx';

export default function EditorialFeature({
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
  imageNote,
}) {
  const isDark = tone === 'dark';

  return (
    <article
      className={`group relative overflow-hidden rounded-[2rem] border shadow-soft transition-shadow duration-300 hover:shadow-lift md:grid md:grid-cols-[1.05fr_0.95fr] ${
        isDark ? 'border-espresso/20 bg-espresso text-cream' : 'border-line bg-surface text-espresso'
      }`}
    >
      <div
        className={`relative h-[20rem] overflow-hidden sm:h-[23rem] md:h-[30rem] lg:h-[32rem] ${
          reverse ? 'md:order-2' : ''
        }`}
      >
        <ImageWithFallback
          src={imageSrc}
          alt={imageAlt || title}
          aspectRatio="h-full w-full"
          className="h-full transition duration-700 ease-out group-hover:scale-[1.04]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-espresso/55 via-transparent to-transparent" />
        <span className="badge badge-accent absolute bottom-4 left-4 backdrop-blur">
          {label}
        </span>
        {imageNote && (
          <span className="absolute right-4 top-4 rounded-full bg-espresso/55 px-2.5 py-1 text-[0.58rem] font-medium uppercase tracking-[0.12em] text-cream/85 backdrop-blur">
            {imageNote}
          </span>
        )}
      </div>

      <div
        className={`flex flex-col justify-between gap-9 p-7 sm:p-9 md:p-12 ${
          reverse ? 'md:order-1' : ''
        }`}
      >
        <div>
          {meta && (
            <p
              className={`flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] ${
                isDark ? 'text-cream/55' : 'text-sage'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${isDark ? 'bg-terracotta' : 'bg-sage'}`}
                aria-hidden="true"
              />
              {meta}
            </p>
          )}
          <h3
            className={`text-balance mt-4 text-4xl leading-[0.98] md:text-5xl ${
              isDark ? 'text-cream' : 'text-espresso'
            }`}
          >
            {title}
          </h3>
          <p
            className={`mt-5 max-w-md text-sm leading-7 md:text-[0.95rem] ${
              isDark ? 'text-cream/65' : 'text-muted'
            }`}
          >
            {description}
          </p>
        </div>

        <button
          type="button"
          onClick={onAction}
          className={`btn w-fit ${isDark ? 'btn-light' : 'btn-dark'}`}
        >
          {actionLabel}
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}
