import React, { useRef } from 'react';

/**
 * Diadaptasi dari ReactBits <GlareHover />: kilau diagonal melintas saat hover/focus.
 * Warna default = Facet, mengikuti "berlian" di emblem Himar.
 */
export default function GlareHover({
  children,
  className = '',
  glareColor = '191, 215, 220',
  glareOpacity = 0.32,
  duration = 900,
  as: Tag = 'div',
  ...rest
}) {
  const glareRef = useRef(null);

  const run = () => {
    const el = glareRef.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    el.style.transition = 'none';
    el.style.backgroundPosition = '-120% -120%';
    // paksa reflow agar transisi berulang setiap hover
    void el.offsetWidth;
    el.style.transition = `background-position ${duration}ms cubic-bezier(0.22, 1, 0.36, 1)`;
    el.style.backgroundPosition = '120% 120%';
  };

  return (
    <Tag className={`relative overflow-hidden ${className}`} onPointerEnter={run} onFocus={run} {...rest}>
      {children}
      <span
        ref={glareRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10"
        style={{
          background: `linear-gradient(-45deg, transparent 60%, rgba(${glareColor}, ${glareOpacity}) 70%, transparent 80%)`,
          backgroundSize: '250% 250%',
          backgroundRepeat: 'no-repeat',
          backgroundPosition: '-120% -120%',
          mixBlendMode: 'screen',
        }}
      />
    </Tag>
  );
}
