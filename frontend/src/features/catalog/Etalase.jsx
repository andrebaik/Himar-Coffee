import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Check, ChevronLeft, ChevronRight, Minus, Plus, ShoppingBag } from 'lucide-react';
import { formatRupiah } from '../../lib/format.js';
import { getMenuImage } from '../../lib/media.js';
import { useCart } from '../cart/CartContext.jsx';
import HimarEmblem from '../../components/fx/HimarEmblem.jsx';

const EASE = [0.16, 1, 0.3, 1];
const MAX_QTY = 200;
const SIGNATURE = 'Signature Coffee';

const SHORT = {
  'Signature Coffee': 'Signature',
  'Coffee Based': 'Kopi',
  'Milky Based': 'Susu',
  'Tea Based': 'Teh',
  'Mixed Drink': 'Mix',
  'Mocktail Coffee': 'Mocktail',
  'Main Course': 'Makan berat',
  Appetizer: 'Pembuka',
  'Light Bites': 'Camilan',
  'Sweet Bites': 'Manis',
  Additional: 'Tambahan',
};

const variantsOf = (m) => (Array.isArray(m?.variants) ? m.variants : []);

// Nama menu naik kata per kata saat menu di etalase berganti.
function RisingName({ text, reduce }) {
  return (
    <span className="block">
      {text.split(' ').map((word, i) => (
        <span key={`${word}-${i}`} className="inline-block overflow-hidden pb-[0.08em] align-bottom">
          <motion.span
            className="inline-block"
            initial={reduce ? false : { y: '105%' }}
            animate={{ y: '0%' }}
            transition={{ duration: 0.6, delay: 0.08 + i * 0.06, ease: EASE }}
          >
            {word}
            {' '}
          </motion.span>
        </span>
      ))}
    </span>
  );
}

// Gaya etalase (?gaya=etalase): satu menu tampil besar di "meja bar" pasir,
// pesan langsung dari etalase, deretan menu kategori di bawahnya.
export default function Etalase({ groups }) {
  const reduce = useReducedMotion();
  const { addToCart } = useCart();
  const [cat, setCat] = useState(groups.find((g) => g.cat === SIGNATURE)?.cat ?? groups[0]?.cat);
  const items = useMemo(() => groups.find((g) => g.cat === cat)?.items ?? [], [groups, cat]);
  const [index, setIndex] = useState(0);
  const [dir, setDir] = useState(1);
  const [variant, setVariant] = useState(null);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(null);
  const [turn, setTurn] = useState(0);
  const railRef = useRef(null);

  const menu = items[index] ?? items[0];
  const img = getMenuImage(menu);
  const variants = variantsOf(menu);
  const isSignature = menu?.category === SIGNATURE;
  const unit = (menu?.price ?? 0) + (variant?.extra_price || 0);

  // Ganti kategori: mulai dari menu pertama yang berfoto.
  useEffect(() => {
    const first = items.findIndex((m) => getMenuImage(m));
    setIndex(first === -1 ? 0 : first);
  }, [items]);

  useEffect(() => {
    setVariant(variantsOf(menu)[0] ?? null);
    setQty(1);
    setTurn((t) => t + 1);
    railRef.current?.querySelector(`[data-idx="${index}"]`)?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: reduce ? 'auto' : 'smooth' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [menu?.id]);

  const go = (next) => {
    if (!items.length) return;
    const n = (next + items.length) % items.length;
    setDir(n > index || (index === items.length - 1 && n === 0) ? 1 : -1);
    setIndex(n);
  };

  const flash = (id) => {
    setAdded(id);
    window.setTimeout(() => setAdded((cur) => (cur === id ? null : cur)), 1400);
  };

  const addHere = () => {
    if (!menu || menu.is_available === false) return;
    addToCart(menu, variant, qty);
    flash(`stage-${menu.id}`);
  };

  const quickAdd = (m) => {
    if (m.is_available === false) return;
    addToCart(m, variantsOf(m)[0] ?? null, 1);
    flash(`rail-${m.id}`);
  };

  const onKey = (e) => {
    if (e.key === 'ArrowRight') go(index + 1);
    if (e.key === 'ArrowLeft') go(index - 1);
  };

  if (!menu) return null;
  const available = menu.is_available !== false;

  return (
    <div className="pb-[var(--section-space)]">
      {/* Kategori: teks besar, berlian di kategori aktif */}
      <div className="sticky top-[var(--nav-offset)] z-30 border-b border-line bg-roast/[0.97] pt-4 transition-[top] duration-[450ms] ease-[var(--ease-out-quart)] md:pt-5">
        <div className="wrap">
        <div role="tablist" aria-label="Kategori menu" className="no-scrollbar -mx-[var(--page-gutter)] flex gap-6 overflow-x-auto px-[var(--page-gutter)] pb-2 md:gap-9">
          {groups.map((g) => {
            const active = g.cat === cat;
            return (
              <button
                key={g.cat}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setCat(g.cat)}
                className={`relative shrink-0 pb-3 text-left transition-colors duration-300 ${active ? 'text-sand' : 'text-foam/40 hover:text-foam/75'}`}
              >
                <span className="headline text-[clamp(1.35rem,2.4vw,2rem)] [color:inherit]">{SHORT[g.cat] || g.cat}</span>
                <sup className="ml-1 text-xs text-husk">{g.items.length}</sup>
                {active && (
                  <motion.span
                    layoutId="etalase-diamond"
                    className="absolute bottom-0 left-1 h-2 w-2 rotate-45 bg-facet"
                    transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 34 }}
                  />
                )}
              </button>
            );
          })}
        </div>
        </div>
      </div>

      {/* Meja bar: satu menu besar */}
      <section
        aria-roledescription="etalase"
        aria-label={`${menu.name}, ${index + 1} dari ${items.length}`}
        tabIndex={0}
        onKeyDown={onKey}
        className="relative overflow-hidden bg-sand text-roast focus-visible:outline-offset-[-4px]"
      >
        <div className="wrap grid min-h-[min(46rem,calc(100svh-9rem))] items-center gap-8 py-10 md:grid-cols-[1.1fr_1fr] md:gap-14 md:py-14">
          {/* Foto */}
          <div className="relative mx-auto aspect-square w-full max-w-[34rem]">
            <motion.div
              aria-hidden="true"
              className="absolute inset-[-22%] text-roast/[0.13]"
              animate={{ rotate: reduce ? 0 : turn * 24 }}
              transition={{ type: 'spring', stiffness: 60, damping: 18 }}
            >
              <HimarEmblem title="" className="h-full w-full" />
            </motion.div>

            <AnimatePresence initial={false} custom={dir} mode="popLayout">
              <motion.div
                key={menu.id}
                custom={dir}
                variants={{
                  enter: (d) => (reduce ? { opacity: 0 } : { opacity: 0, x: d * 120, scale: 0.88, rotate: d * 6 }),
                  center: { opacity: 1, x: 0, scale: 1, rotate: 0 },
                  exit: (d) => (reduce ? { opacity: 0 } : { opacity: 0, x: d * -120, scale: 0.9, rotate: d * -6 }),
                }}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.6, ease: EASE }}
                drag={reduce ? false : 'x'}
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.35}
                onDragEnd={(_, info) => {
                  if (info.offset.x < -70) go(index + 1);
                  else if (info.offset.x > 70) go(index - 1);
                }}
                className="absolute inset-0 cursor-grab overflow-hidden rounded-[var(--radius-sheet)] bg-sand active:cursor-grabbing"
              >
                {img ? (
                  <img src={img} alt={`Foto ${menu.name}`} draggable={false} className="h-full w-full select-none object-cover mix-blend-multiply" />
                ) : (
                  <div className="flex h-full items-center justify-center bg-roast/[0.06] p-10">
                    <span className="display text-center text-[clamp(2.5rem,6vw,4.5rem)] leading-[0.95] text-roast/25 [color:inherit]">{menu.name}</span>
                  </div>
                )}
                {/* Kilau berlian menyapu sekali */}
                {!reduce && (
                  <motion.span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-facet/45 to-transparent mix-blend-screen"
                    initial={{ x: '0%' }}
                    animate={{ x: '400%' }}
                    transition={{ duration: 1.1, delay: 0.35, ease: [0.4, 0, 0.2, 1] }}
                  />
                )}
              </motion.div>
            </AnimatePresence>

            <div className="absolute inset-x-0 -bottom-5 flex justify-between md:-bottom-6">
              <button type="button" onClick={() => go(index - 1)} aria-label="Menu sebelumnya" className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-roast text-sand transition-transform hover:scale-105 active:scale-95">
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
              <button type="button" onClick={() => go(index + 1)} aria-label="Menu berikutnya" className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-roast text-sand transition-transform hover:scale-105 active:scale-95">
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Detail + pesan */}
          <div className="pt-4 md:pt-0">
            <p className="text-sm tabular-nums text-roast/60">
              {menu.category} &nbsp;{index + 1}/{items.length}
            </p>
            <h2 key={`name-${menu.id}`} className="display mt-2 text-[clamp(2.6rem,6vw,5rem)] leading-[0.92] [color:inherit]">
              <RisingName text={menu.name} reduce={reduce} />
            </h2>
            {menu.description && (
              <motion.p
                key={`desc-${menu.id}`}
                initial={reduce ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.25, ease: EASE }}
                className="mt-5 max-w-[46ch] text-lg leading-8 text-roast/75"
              >
                {menu.description}
              </motion.p>
            )}

            {variants.length > 1 && (
              <div className="mt-7 inline-flex rounded-full bg-roast/10 p-1" role="radiogroup" aria-label="Varian">
                {variants.map((v) => {
                  const on = variant?.name === v.name;
                  return (
                    <button
                      key={v.name}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => setVariant(v)}
                      className={`relative min-h-11 rounded-full px-5 text-sm font-semibold transition-colors ${on ? 'text-sand' : 'text-roast/70 hover:text-roast'}`}
                    >
                      {on && <motion.span layoutId="etalase-variant" className="absolute inset-0 rounded-full bg-roast" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                      <span className="relative">
                        {v.name}
                        {v.extra_price > 0 && <span className="ml-1 opacity-70">+{v.extra_price / 1000}k</span>}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center rounded-full border border-roast/25">
                <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Kurangi jumlah" className="inline-flex h-12 w-12 items-center justify-center rounded-full hover:bg-roast/10">
                  <Minus className="h-4 w-4" aria-hidden="true" />
                </button>
                <span className="min-w-10 text-center text-lg font-semibold tabular-nums" aria-live="polite">{qty}</span>
                <button type="button" onClick={() => setQty((q) => Math.min(MAX_QTY, q + 1))} aria-label="Tambah jumlah" className="inline-flex h-12 w-12 items-center justify-center rounded-full hover:bg-roast/10">
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              {isSignature && (
                <button type="button" onClick={() => setQty((q) => Math.min(MAX_QTY, q + 12))} className="min-h-12 rounded-full border border-roast/25 px-5 text-sm font-semibold hover:border-roast">
                  +1 lusin
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={addHere}
              disabled={!available}
              className="mt-6 inline-flex min-h-16 w-full max-w-md items-center justify-between gap-4 rounded-full bg-roast px-7 text-lg font-semibold text-sand transition-transform active:scale-[0.98] disabled:opacity-50"
            >
              <AnimatePresence mode="wait" initial={false}>
                {added === `stage-${menu.id}` ? (
                  <motion.span key="ok" initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -12, opacity: 0 }} className="inline-flex items-center gap-2 text-facet">
                    <Check className="h-5 w-5" aria-hidden="true" />
                    Masuk keranjang
                  </motion.span>
                ) : (
                  <motion.span key="add" initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -12, opacity: 0 }} className="inline-flex items-center gap-2">
                    <ShoppingBag className="h-5 w-5" aria-hidden="true" />
                    {available ? 'Tambah' : 'Sedang habis'}
                  </motion.span>
                )}
              </AnimatePresence>
              <span className="tabular-nums">{formatRupiah(unit * qty)}</span>
            </button>
            {isSignature && <p className="mt-4 max-w-md text-sm leading-6 text-roast/60">Signature dihitung dua kali untuk minimum Himar Delivery, dan bisa dikirim ke luar kota mulai 3 lusin.</p>}
          </div>
        </div>
      </section>

      {/* Deretan menu kategori */}
      <div className="wrap mt-10">
        <ul ref={railRef} className="no-scrollbar -mx-[var(--page-gutter)] flex snap-x gap-4 overflow-x-auto scroll-px-[var(--page-gutter)] px-[var(--page-gutter)] pb-3">
          {items.map((m, i) => {
            const on = i === index;
            const mImg = getMenuImage(m);
            return (
              <li key={m.id} data-idx={i} className="w-40 shrink-0 snap-start md:w-48">
                <div className={`group relative rounded-[var(--radius-card)] p-2 transition-colors ${on ? 'bg-crema-high' : 'hover:bg-crema'}`}>
                  <button type="button" onClick={() => { setDir(i > index ? 1 : -1); setIndex(i); }} aria-current={on ? 'true' : undefined} className="block w-full text-left">
                    <span className="relative block aspect-square overflow-hidden rounded-xl bg-sand">
                      {mImg ? (
                        <img src={mImg} alt="" loading="lazy" className="h-full w-full object-cover mix-blend-multiply transition-transform duration-500 group-hover:scale-105" />
                      ) : (
                        <span className="flex h-full items-center justify-center p-3 text-center text-sm font-semibold text-roast/45">{m.name}</span>
                      )}
                      {on && <span aria-hidden="true" className="absolute left-2 top-2 h-2.5 w-2.5 rotate-45 bg-facet" />}
                    </span>
                    <span className={`mt-2 block truncate text-sm font-semibold ${on ? 'text-sand' : 'text-foam/80'}`}>{m.name}</span>
                    <span className="block text-sm tabular-nums text-husk">{m.is_available === false ? 'Habis' : formatRupiah(m.price)}</span>
                  </button>
                  {m.is_available !== false && (
                    <button
                      type="button"
                      onClick={() => quickAdd(m)}
                      aria-label={`Tambah ${m.name} ke keranjang`}
                      className="absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-full bg-roast/85 text-sand backdrop-blur transition-transform hover:scale-110 active:scale-95"
                    >
                      {added === `rail-${m.id}` ? <Check className="h-4 w-4 text-facet" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />}
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
