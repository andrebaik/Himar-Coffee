import React from 'react';
import { SOCIALS } from '../lib/store.js';

function InstagramIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" {...props}>
      <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
      <circle cx="12" cy="12" r="4.2" />
      <circle cx="17.6" cy="6.4" r="1.1" fill="currentColor" stroke="none" />
    </svg>
  );
}

function TikTokIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5c-1.42 0-2.6-1.16-2.6-2.6 0-1.72 1.66-3.01 3.37-2.48V9.66c-3.45-.46-6.47 2.22-6.47 5.64 0 3.33 2.76 5.7 5.69 5.7 3.14 0 5.69-2.55 5.69-5.7V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3s-1.88.09-3.24-1.48Z" />
    </svg>
  );
}

const ICONS = { Instagram: InstagramIcon, TikTok: TikTokIcon };

// Tombol ikon sosial media; nama dan handle dibacakan lewat aria-label.
export default function SocialLinks({ className = '' }) {
  return (
    <div className={`flex gap-3 ${className}`}>
      {SOCIALS.map((s) => {
        const Icon = ICONS[s.name];
        return (
          <a
            key={s.name}
            href={s.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${s.name} Himar Coffee (${s.handle})`}
            title={`${s.name} ${s.handle}`}
            className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-line-strong text-sand transition-colors duration-300 hover:border-sand hover:bg-sand hover:text-roast focus-visible:bg-sand focus-visible:text-roast"
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
          </a>
        );
      })}
    </div>
  );
}
