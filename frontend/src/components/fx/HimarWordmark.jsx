import React from 'react';
import { WORD_D, WORD_VIEWBOX } from './brandPaths.js';

export default function HimarWordmark({ className = '', title = 'Himar' }) {
  return (
    <svg viewBox={WORD_VIEWBOX} className={className} role="img" aria-label={title} xmlns="http://www.w3.org/2000/svg">
      <path d={WORD_D} fill="currentColor" fillRule="evenodd" />
    </svg>
  );
}
