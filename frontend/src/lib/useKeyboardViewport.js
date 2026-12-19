import { useEffect, useState } from 'react';

/**
 * Ukuran layar yang benar-benar terlihat saat keyboard HP terbuka.
 *
 * Panel `fixed inset-0` mengikuti layout viewport, yang di iOS Safari (dan Android bila
 * interactive-widget tidak didukung) tidak mengecil saat keyboard muncul, sehingga kolom ketik
 * tertutup keyboard atau kepala panel terdorong keluar layar. Hook ini membaca window.visualViewport
 * dan mengembalikan style { top, height } agar panel pas di atas keyboard.
 *
 * active: pasang hanya saat panel terbuka. Mengembalikan undefined di desktop / tanpa visualViewport.
 * onChange: dipanggil setiap ukuran berubah (misalnya untuk menggulir pesan ke bawah).
 */
export default function useKeyboardViewport(active, { maxWidth = 767, onChange } = {}) {
  const [style, setStyle] = useState(undefined);

  useEffect(() => {
    const vv = typeof window !== 'undefined' ? window.visualViewport : null;
    if (!active || !vv) {
      setStyle(undefined);
      return undefined;
    }
    const mobile = window.matchMedia(`(max-width: ${maxWidth}px)`);

    const update = () => {
      if (!mobile.matches) {
        setStyle(undefined);
        return;
      }
      setStyle({ top: `${vv.offsetTop}px`, height: `${vv.height}px`, bottom: 'auto' });
      onChange?.();
    };

    update();
    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
    mobile.addEventListener('change', update);
    return () => {
      vv.removeEventListener('resize', update);
      vv.removeEventListener('scroll', update);
      mobile.removeEventListener('change', update);
    };
    // onChange sengaja tidak masuk dependensi: cukup versi terakhir yang dipanggil.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, maxWidth]);

  return style;
}
