import { useSyncExternalStore } from 'react';

// Batas yang sama dengan mobile.css
const mobileQuery = window.matchMedia('(max-width: 767px)');

const subscribe = (onChange) => {
  mobileQuery.addEventListener('change', onChange);
  return () => mobileQuery.removeEventListener('change', onChange);
};

export const useIsMobile = () => useSyncExternalStore(subscribe, () => mobileQuery.matches);
