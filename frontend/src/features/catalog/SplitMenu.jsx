import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import MenuRow from './MenuRow.jsx';

const idFor = (cat) => `kat-${cat.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

// Gaya split (?gaya=split): seperti buku menu. Desktop: daftar kategori menempel di kiri,
// kategori yang sedang dibaca ditandai berlian; isi di kanan. HP: kategori bertumpuk.
export default function SplitMenu({ groups, onSelect }) {
  const reduceMotion = useReducedMotion();
  const [active, setActive] = useState(groups[0]?.cat ?? '');

  useEffect(() => {
    const sections = groups.map((g) => document.getElementById(idFor(g.cat))).filter(Boolean);
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.dataset.cat);
      },
      { rootMargin: '-25% 0px -65% 0px' },
    );
    sections.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, [groups]);

  const jump = (cat) => {
    setActive(cat);
    document.getElementById(idFor(cat))?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  };

  return (
    <div className="wrap grid grid-cols-[minmax(0,1fr)] gap-12 pb-[var(--section-space)] pt-12 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-16">
      <nav aria-label="Kategori menu" className="hidden lg:block">
        <ul className="sticky top-[calc(var(--nav-offset)+2rem)] grid gap-1 transition-[top] duration-[450ms]">
          {groups.map(({ cat, items }) => {
            const isActive = active === cat;
            return (
              <li key={cat}>
                <button
                  type="button"
                  onClick={() => jump(cat)}
                  aria-current={isActive ? 'true' : undefined}
                  className={`group flex min-h-11 w-full items-center gap-3 text-left transition-colors duration-300 ${
                    isActive ? 'text-sand' : 'text-foam/45 hover:text-foam/80'
                  }`}
                >
                  <span className="relative flex h-3 w-3 shrink-0 items-center justify-center" aria-hidden="true">
                    {isActive && (
                      <motion.span
                        layoutId="split-diamond"
                        className="h-2 w-2 rotate-45 bg-facet"
                        transition={reduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 400, damping: 34 }}
                      />
                    )}
                  </span>
                  <span className="headline flex-1 text-xl leading-tight [color:inherit]">{cat}</span>
                  <span className="text-sm tabular-nums text-husk">{items.length}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="grid gap-16">
        {groups.map(({ cat, items }) => (
          <section key={cat} id={idFor(cat)} data-cat={cat} aria-labelledby={`${idFor(cat)}-judul`} className="scroll-mt-[calc(var(--nav-h)+5rem)] lg:scroll-mt-[calc(var(--nav-h)+2rem)]">
            <h2 id={`${idFor(cat)}-judul`} className="headline border-b border-line-strong pb-4 text-[clamp(2rem,4vw,3rem)]">
              {cat}
            </h2>
            <ul>
              {items.map((menu) => (
                <MenuRow key={menu.id} menu={menu} onSelect={onSelect} size="lg" />
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
