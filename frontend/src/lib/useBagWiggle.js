import { useEffect, useRef, useState } from 'react';

/**
 * Ikon keranjang di tombol keranjang bergoyang sekali setiap jumlah item bertambah
 * (tidak saat halaman pertama dimuat atau saat item dikurangi).
 * Kembalikan { key, className } untuk dipasang di ikon.
 */
export default function useBagWiggle(totalQuantity) {
  const previous = useRef(totalQuantity);
  const [wiggle, setWiggle] = useState(0);

  useEffect(() => {
    if (totalQuantity > previous.current) setWiggle((n) => n + 1);
    previous.current = totalQuantity;
  }, [totalQuantity]);

  return { key: `bag-${wiggle}`, className: wiggle > 0 ? 'animate-bag-wiggle' : '' };
}
