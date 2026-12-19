import { useEffect, useState } from 'react';
import client from '../../api/client.js';

// Daftar menu untuk kartu di jawaban barista. Diambil sekali saat panel pertama dibuka.
let request = null;

export function useMenuIndex(enabled) {
  const [menus, setMenus] = useState([]);

  useEffect(() => {
    if (!enabled) return undefined;
    let alive = true;
    request ??= client
      .get('/menus')
      .then((res) => res.data.data || [])
      .catch(() => {
        request = null; // gagal: coba lagi saat panel dibuka berikutnya
        return [];
      });
    request.then((list) => alive && setMenus(list));
    return () => {
      alive = false;
    };
  }, [enabled]);

  return menus;
}
