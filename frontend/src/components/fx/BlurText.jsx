import React from 'react';
import { motion, useReducedMotion } from 'motion/react';

/**
 * Diadaptasi dari ReactBits <BlurText />: kata muncul satu per satu dari blur.
 * Hanya dipakai untuk headline hero (satu momen).
 */
export default function BlurText({ text, as: Tag = 'p', className = '', delay = 0, stagger = 0.08 }) {
  const reduce = useReducedMotion();
  const words = text.split(' ');
  const MotionTag = motion[Tag] ?? motion.p;

  if (reduce) return <Tag className={className}>{text}</Tag>;

  return (
    <MotionTag
      className={className}
      aria-label={text}
      initial="hidden"
      animate="visible"
      variants={{ visible: { transition: { staggerChildren: stagger, delayChildren: delay } } }}
    >
      {words.map((word, i) => (
        <motion.span
          key={`${word}-${i}`}
          aria-hidden="true"
          className="inline-block will-change-[filter,transform]"
          variants={{
            hidden: { opacity: 0, y: '0.35em', filter: 'blur(12px)' },
            visible: {
              opacity: 1,
              y: 0,
              filter: 'blur(0px)',
              transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1] },
            },
          }}
        >
          {word}
          {i < words.length - 1 ? ' ' : ''}
        </motion.span>
      ))}
    </MotionTag>
  );
}
