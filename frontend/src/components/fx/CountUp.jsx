import { useEffect, useRef, useState } from 'react';
import { animate, useReducedMotion } from 'motion/react';

/**
 * Diadaptasi dari ReactBits <CountUp />: angka bergulir halus ke nilai baru.
 * format: fungsi pemformat (mis. formatRupiah).
 */
export default function CountUp({ value, format = (n) => String(Math.round(n)), duration = 0.6 }) {
  const reduce = useReducedMotion();
  const [display, setDisplay] = useState(value);
  const fromRef = useRef(value);

  useEffect(() => {
    if (reduce) {
      setDisplay(value);
      fromRef.current = value;
      return undefined;
    }
    const controls = animate(fromRef.current, value, {
      duration,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => setDisplay(v),
    });
    fromRef.current = value;
    return () => controls.stop();
  }, [value, duration, reduce]);

  return format(Math.round(display));
}
