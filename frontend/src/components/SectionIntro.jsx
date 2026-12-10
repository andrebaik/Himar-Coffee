import React from 'react';
import { Link } from 'react-router-dom';

export default function SectionIntro({
  eyebrow,
  title,
  description,
  linkLabel,
  linkTo,
  tone = 'default',
}) {
  const toneClass = tone === 'light' ? 'text-[#fbf7f0]' : 'text-[#1a110c]';
  const descriptionClass = tone === 'light' ? 'text-[#f3ece0]/72' : 'text-[#594d44]';

  return (
    <div className={`flex flex-col gap-4 ${toneClass}`}>
      {eyebrow && (
        <span className={tone === 'light' ? 'eyebrow text-[#e08b65]' : 'eyebrow'}>{eyebrow}</span>
      )}
      <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between md:gap-10">
        <div className="max-w-2xl">
          <h2 className="max-w-3xl text-4xl font-medium leading-[0.95] tracking-[-0.04em] md:text-5xl lg:text-[3.5rem]">
            {title}
          </h2>
          {description && (
            <p className={`mt-5 max-w-xl text-sm leading-7 md:text-base md:leading-8 ${descriptionClass}`}>
              {description}
            </p>
          )}
        </div>
        {linkLabel && linkTo && (
          <Link
            className={tone === 'light' ? 'editorial-link text-[#fbf7f0]' : 'editorial-link'}
            to={linkTo}
          >
            {linkLabel}
          </Link>
        )}
      </div>
    </div>
  );
}
