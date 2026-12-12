import React, { useRef } from 'react';
import {
  motion,
  useAnimationFrame,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from 'motion/react';

function wrap(min, max, v) {
  const range = max - min;
  return ((((v - min) % range) + range) % range) + min;
}

/**
 * Diadaptasi dari ReactBits <ScrollVelocity />: strip teks berjalan pelan,
 * lebih cepat (dan berbalik arah) mengikuti kecepatan scroll.
 */
export default function ScrollVelocity({ items, baseVelocity = -2.2, className = '', itemClassName = '', separator }) {
  const reduce = useReducedMotion();
  const baseX = useMotionValue(0);
  const { scrollY } = useScroll();
  const scrollVelocity = useVelocity(scrollY);
  const smoothVelocity = useSpring(scrollVelocity, { damping: 50, stiffness: 400 });
  const velocityFactor = useTransform(smoothVelocity, [0, 1000], [0, 4], { clamp: false });
  const x = useTransform(baseX, (v) => `${wrap(-50, 0, v)}%`);
  const direction = useRef(1);

  useAnimationFrame((_, delta) => {
    if (reduce) return;
    let moveBy = direction.current * baseVelocity * (delta / 1000);
    const vf = velocityFactor.get();
    if (vf < 0) direction.current = -1;
    else if (vf > 0) direction.current = 1;
    moveBy += direction.current * moveBy * vf;
    baseX.set(baseX.get() + moveBy);
  });

  const row = (
    <span className="flex shrink-0 items-center">
      {items.map((item) => (
        <span key={item} className="flex items-center">
          <span className={itemClassName}>{item}</span>
          {separator}
        </span>
      ))}
    </span>
  );

  return (
    <div className={`overflow-hidden ${className}`} aria-hidden="true">
      <motion.div className="flex w-max whitespace-nowrap" style={{ x: reduce ? 0 : x }}>
        {row}
        {row}
      </motion.div>
    </div>
  );
}
