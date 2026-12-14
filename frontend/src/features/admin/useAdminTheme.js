import { useEffect } from 'react';

// Area kerja admin memakai tema terang. Atribut dipasang di <body> supaya portal
// (Sheet, AdminDialog, toast) ikut terang, dan dicabut saat keluar dari admin.
export default function useAdminTheme() {
  useEffect(() => {
    const body = document.body;
    body.dataset.adminTheme = 'light';
    return () => {
      delete body.dataset.adminTheme;
    };
  }, []);
}
