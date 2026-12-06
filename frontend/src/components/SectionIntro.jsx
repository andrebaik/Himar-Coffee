import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';

export default function SectionIntro({
  eyebrow,
  title,
  description,
  linkLabel,
  linkTo,
  tone = 'default',
}) {
  const isLight = tone === 'light';

  return (
    <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between md:gap-10">
      <div className="max-w-2xl">
        {eyebrow && (
          <span className={isLight ? 'eyebrow eyebrow-light' : 'eyebrow'}>{eyebrow}</span>
        )}
        <h2
          className={`section-title text-balance mt-5 ${isLight ? 'text-cream' : 'text-espresso'}`}
        >
          {title}
        </h2>
        {description && (
          <p
            className={`mt-4 max-w-xl text-sm leading-7 md:text-base ${
              isLight ? 'text-cream/70' : 'text-muted'
            }`}
          >
            {description}
          </p>
        )}
      </div>

      {linkLabel && linkTo && (
        <Link
          className={`btn btn-sm w-fit shrink-0 ${
            isLight
              ? 'border-cream/25 bg-transparent text-cream hover:bg-cream/10'
              : 'btn-outline'
          }`}
          to={linkTo}
        >
          {linkLabel}
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}
