import React from 'react';

// lucide-react tidak menyediakan logo TikTok, jadi kedua ikon digambar dengan gaya yang sama di sini
const SOCIAL_LINKS = [
  {
    name: 'Instagram',
    url: 'https://www.instagram.com/himarcoffee_',
    icon: (
      <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
        <circle cx="12" cy="12" r="4.4" />
        <path d="M17.4 6.6h.01" strokeWidth="2.6" />
      </g>
    ),
  },
  {
    name: 'TikTok',
    url: 'https://www.tiktok.com/@himarcoffee',
    icon: (
      <path
        fill="currentColor"
        d="M19.6 6.7a4.8 4.8 0 0 1-3.8-4.2V2h-3.4v13.7a2.9 2.9 0 1 1-2.9-2.9c.3 0 .6 0 .9.1V9.4a6.4 6.4 0 1 0 5.5 6.3V8.7a8.2 8.2 0 0 0 4.8 1.5V6.8a4.8 4.8 0 0 1-1.1-.1z"
      />
    ),
  },
];

export default function SocialLinks({ className = '', tabIndex }) {
  return (
    <div className={`craft-social ${className}`}>
      {SOCIAL_LINKS.map(({ name, url, icon }) => (
        <a
          key={name}
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="craft-social-link"
          aria-label={`${name} Himar Coffee (buka tab baru)`}
          tabIndex={tabIndex}
        >
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            {icon}
          </svg>
        </a>
      ))}
    </div>
  );
}
