import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { Check } from 'lucide-react';
import { useCart } from '../cart/CartContext.jsx';
import { formatRupiah } from '../../lib/format.js';
import { getMenuImage } from '../../lib/media.js';
import { CATEGORY_SHORT } from '../../lib/categories.js';
import HimarEmblem from '../../components/fx/HimarEmblem.jsx';

/*
 * Buku menu bertumpuk: tiap kategori satu lembar. Saat di-scroll, lembar berikutnya
 * naik menutupi lembar sebelumnya, yang mengecil dan meredup.
 * Harga per varian (Hot/Cold) adalah tombol: ketuk untuk langsung menambah ke keranjang.
 */

const EASE = [0.16, 1, 0.3, 1];
const TABS_H = 56; // tinggi bilah kategori (px)
const VARIANT_ORDER = ['Hot', 'Cold'];

const NOTES = {
  'Signature Coffee': 'Dihitung dua kali untuk minimum Himar Delivery.',
};

// 16000 -> "16", 12500 -> "12,5"
const ribu = (n) => ((Number(n) || 0) / 1000).toLocaleString('id-ID', { maximumFractionDigits: 1 });

const TONES = [
  {
    sheet: 'bg-sand text-roast',
    muted: 'text-roast/65',
    rule: 'border-roast/15',
    head: 'text-roast/55',
    cell: 'border-roast/25 text-roast hover:border-roast hover:bg-roast hover:text-sand',
  },
  {
    sheet: 'bg-crema text-foam',
    muted: 'text-husk',
    rule: 'border-line',
    head: 'text-husk',
    cell: 'border-line-strong text-sand hover:border-sand hover:bg-sand hover:text-roast',
  },
];

const variantsOf = (m) => (Array.isArray(m?.variants) ? m.variants : []);

function columnsFor(items) {
  const names = new Set();
  items.forEach((m) => variantsOf(m).forEach((v) => names.add(v.name)));
  const rank = (n) => {
    const i = VARIANT_ORDER.indexOf(n);
    return i === -1 ? 99 : i;
  };
  return [...names].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
}

const gridCols = (n) => ({ gridTemplateColumns: `minmax(0,1fr) repeat(${n}, var(--cell))` });

// Harga sebagai tombol: angka berputar jadi centang saat ditambah, lalu kembali.
function PriceCell({ menu, variant, tone, span = 1, reduce }) {
  const { addToCart, items } = useCart();
  const [done, setDone] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const vname = variant?.name || null;
  const price = (menu.price || 0) + (variant?.extra_price || 0);
  const inCart = items.reduce(
    (sum, i) => (i.menu_id === menu.id && (i.variant || null) === vname ? sum + i.quantity : sum),
    0,
  );

  const add = () => {
    addToCart(menu, variant, 1);
    setDone(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setDone(false), 1100);
  };

  return (
    <button
      type="button"
      onClick={add}
      aria-label={`Tambah ${menu.name}${vname ? ` ${vname}` : ''} ke keranjang, ${formatRupiah(price)}${inCart ? `, sudah ${inCart} di keranjang` : ''}`}
      style={span > 1 ? { gridColumn: `span ${span} / span ${span}` } : undefined}
      className={`relative inline-flex h-12 items-center justify-center rounded-xl border text-[1.15rem] font-bold tabular-nums transition-colors duration-200 active:scale-95 md:h-14 md:text-[1.3rem] ${
        done ? 'border-facet bg-facet text-roast' : tone.cell
      }`}
    >
      <span className="relative block h-[1.4em] overflow-hidden">
        <AnimatePresence initial={false} mode="popLayout">
          <motion.span
            key={done ? 'ok' : 'harga'}
            className="flex h-[1.4em] items-center justify-center"
            initial={reduce ? { opacity: 0 } : { y: '110%' }}
            animate={reduce ? { opacity: 1 } : { y: '0%' }}
            exit={reduce ? { opacity: 0 } : { y: '-110%' }}
            transition={{ duration: 0.32, ease: EASE }}
          >
            {done ? <Check className="h-5 w-5" strokeWidth={3} aria-hidden="true" /> : ribu(price)}
          </motion.span>
        </AnimatePresence>
      </span>
      {inCart > 0 && (
        <span
          aria-hidden="true"
          className="absolute -right-2 -top-2 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-facet px-1 text-[0.7rem] font-bold text-roast"
        >
          {inCart}
        </span>
      )}
    </button>
  );
}

function Row({ menu, cols, tone, onSelect, onFeature, reduce }) {
  const variants = variantsOf(menu);
  const available = menu.is_available !== false;
  const n = Math.max(1, cols.length);

  let cells;
  if (!available) {
    cells = (
      <span style={{ gridColumn: `span ${n} / span ${n}` }} className={`text-center text-sm ${tone.muted}`}>
        Habis
      </span>
    );
  } else if (!cols.length || !variants.length) {
    cells = <PriceCell menu={menu} variant={null} tone={tone} span={n} reduce={reduce} />;
  } else {
    cells = cols.map((c) => {
      const v = variants.find((x) => x.name === c);
      return v ? (
        <PriceCell key={c} menu={menu} variant={v} tone={tone} reduce={reduce} />
      ) : (
        <span key={c} aria-hidden="true" className={`text-center ${tone.muted}`}>
          –
        </span>
      );
    });
  }

  return (
    <li
      className={`grid items-center gap-x-2 border-t py-4 md:gap-x-3 md:py-5 ${tone.rule} ${available ? '' : 'opacity-50'}`}
      style={gridCols(n)}
      onMouseEnter={() => onFeature(menu)}
    >
      <button type="button" onClick={() => onSelect(menu)} onFocus={() => onFeature(menu)} className="group min-w-0 pr-2 text-left">
        <span className="block text-[1.2rem] font-semibold leading-tight underline-offset-4 [font-stretch:85%] group-hover:underline md:text-[1.45rem]">
          {menu.name}
        </span>
        {menu.description && <span className={`mt-1 line-clamp-2 text-sm leading-6 ${tone.muted}`}>{menu.description}</span>}
      </button>
      {cells}
    </li>
  );
}

// Bingkai foto besar (desktop): foto baru tersapu dari bawah menutupi foto lama.
function PhotoMat({ menu, reduce }) {
  const img = getMenuImage(menu);
  return (
    <figure>
      <div className="relative aspect-[4/5] overflow-hidden rounded-[1.25rem] bg-sand">
        <AnimatePresence initial={false}>
          <motion.div
            key={menu.id}
            className={`absolute inset-0 z-[2] ${img ? 'bg-sand' : 'bg-roast'}`}
            initial={reduce ? { opacity: 0 } : { clipPath: 'inset(100% 0% 0% 0%)' }}
            animate={reduce ? { opacity: 1 } : { clipPath: 'inset(0% 0% 0% 0%)' }}
            exit={{ zIndex: 1, opacity: 1, transition: { duration: 0.6 } }}
            transition={{ duration: 0.6, ease: EASE }}
          >
            {img ? (
              <img src={img} alt={`Foto ${menu.name}`} className="h-full w-full object-cover mix-blend-multiply" />
            ) : (
              <div className="flex h-full flex-col justify-between p-8 text-sand">
                <HimarEmblem title="" className="w-16 text-sand/40" />
                <span className="display text-[clamp(2.5rem,4.2vw,4.25rem)] leading-[0.9] opacity-80 [color:inherit]">{menu.name}</span>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </figure>
  );
}

// HP: lembar dibuka dengan deretan foto besar yang bisa digeser.
function Strip({ items, onSelect }) {
  const photos = items.filter((m) => getMenuImage(m));
  if (!photos.length) return null;
  return (
    <ul className="no-scrollbar -mx-[var(--page-gutter)] mt-8 flex snap-x snap-mandatory scroll-px-[var(--page-gutter)] gap-3 overflow-x-auto px-[var(--page-gutter)] lg:hidden">
      {photos.map((m) => (
        <li key={m.id} className="w-[58%] shrink-0 snap-start sm:w-[38%]">
          <button type="button" onClick={() => onSelect(m)} className="block w-full text-left">
            <span className="block aspect-[4/5] overflow-hidden rounded-[1.25rem] bg-sand">
              <img src={getMenuImage(m)} alt="" loading="lazy" className="h-full w-full object-cover mix-blend-multiply" />
            </span>
            <span className="mt-2 block truncate text-sm font-semibold">{m.name}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function Sheet({ group, index, anchorRef, nextAnchorRef, onSelect, reduce }) {
  const tone = TONES[index % 2];
  const ref = useRef(null);
  const [h, setH] = useState(0);
  const firstPhoto = () => group.items.find((m) => getMenuImage(m)) ?? group.items[0];
  const [featured, setFeatured] = useState(firstPhoto);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => setFeatured(firstPhoto()), [group.items]);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(() => setH(el.offsetHeight));
    ro.observe(el);
    setH(el.offsetHeight);
    return () => ro.disconnect();
  }, []);

  const isLast = !nextAnchorRef;
  const still = isLast || reduce;
  const { scrollYProgress } = useScroll({ target: nextAnchorRef ?? anchorRef, offset: ['start end', 'start start'] });
  const scale = useTransform(scrollYProgress, [0, 1], [1, still ? 1 : 0.92]);
  const dim = useTransform(scrollYProgress, [0, 1], [0, still ? 0 : 0.55]);

  // Mengecil di sekitar bagian lembar yang sedang terlihat.
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
  const originY = h > vh - 120 ? h - vh / 2 : h / 2;

  const cols = useMemo(() => columnsFor(group.items), [group.items]);
  const prices = group.items
    .flatMap((m) => (variantsOf(m).length ? variantsOf(m).map((v) => (m.price || 0) + (v.extra_price || 0)) : [m.price || 0]))
    .filter(Boolean);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const titleId = `buku-${index}`;
  const note = NOTES[group.cat];

  return (
    <motion.section
      ref={ref}
      aria-labelledby={titleId}
      className={`sticky transition-[top] duration-[450ms] ease-[var(--ease-out-quart)] [--cell:3.4rem] md:[--cell:4.75rem] ${isLast ? 'rounded-[1.75rem]' : 'rounded-t-[1.75rem]'} ${tone.sheet}`}
      style={{ top: `min(calc(var(--nav-offset) + ${TABS_H}px), calc(100svh - ${h}px))`, scale, transformOrigin: `50% ${originY}px` }}
    >
      <div className="wrap pb-14 pt-10 md:pb-20 md:pt-14">
        <header className="flex flex-wrap items-end justify-between gap-x-10 gap-y-3">
          <h2 id={titleId} className="display max-w-full break-words text-[clamp(2.6rem,7.5vw,6.5rem)] leading-[0.88] [color:inherit]">
            {group.cat}
          </h2>
          <p className={`pb-2 text-sm leading-6 ${tone.muted}`}>
            {group.items.length} menu
            <br />
            Rp{ribu(min)}
            {min !== max ? `–${ribu(max)}` : ''} ribu
          </p>
        </header>
        {note && <p className={`mt-4 max-w-[52ch] ${tone.muted}`}>{note}</p>}

        <Strip items={group.items} onSelect={onSelect} />

        <div className="mt-10 lg:mt-14 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
          <div className="hidden lg:block">
            <div className="sticky top-[calc(var(--nav-offset)+5.5rem)] transition-[top] duration-[450ms]">
              {featured && <PhotoMat menu={featured} reduce={reduce} />}
            </div>
          </div>

          <div>
            <div aria-hidden="true" className={`grid gap-x-2 pb-3 text-sm md:gap-x-3 ${tone.head}`} style={gridCols(Math.max(1, cols.length))}>
              <span>
                <span className="lg:hidden">Harga dalam ribu, ketuk untuk menambah</span>
                <span className="hidden lg:inline">Ketuk harga untuk menambah</span>
              </span>
              {(cols.length ? cols : ['Harga']).map((c) => (
                <span key={c} className="text-center font-semibold">
                  {c}
                </span>
              ))}
            </div>
            <ul>
              {group.items.map((m) => (
                <Row key={m.id} menu={m} cols={cols} tone={tone} onSelect={onSelect} onFeature={setFeatured} reduce={reduce} />
              ))}
            </ul>
          </div>
        </div>
      </div>

      <motion.div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 bg-roast-deep ${isLast ? 'rounded-[1.75rem]' : 'rounded-t-[1.75rem]'}`}
        style={{ opacity: dim }}
      />
    </motion.section>
  );
}

// Bilah kategori: lompat ke lembar, berlian menandai lembar yang sedang dibaca.
function Tabs({ groups, active, onJump, reduce }) {
  const listRef = useRef(null);
  const [x, setX] = useState(null);

  useLayoutEffect(() => {
    const list = listRef.current;
    const btn = list?.querySelector(`[data-i="${active}"]`);
    if (!list || !btn) return;
    setX(btn.offsetLeft + btn.offsetWidth / 2);
    list.scrollTo({ left: btn.offsetLeft - list.clientWidth / 2 + btn.offsetWidth / 2, behavior: 'smooth' });
  }, [active, groups]);

  return (
    <div
      className="sticky top-[var(--nav-offset)] z-30 border-b border-line bg-roast/95 backdrop-blur-md transition-[top] duration-[450ms] ease-[var(--ease-out-quart)]"
      style={{ height: TABS_H }}
    >
      <div className="wrap flex h-full items-center gap-8">
        <nav
          ref={listRef}
          aria-label="Kategori menu"
          className="no-scrollbar relative -mx-[var(--page-gutter)] flex h-full flex-1 items-center gap-6 overflow-x-auto px-[var(--page-gutter)] lg:mx-0 lg:px-0"
        >
          {groups.map((g, i) => (
            <button
              key={g.cat}
              type="button"
              data-i={i}
              onClick={() => onJump(i)}
              aria-current={i === active ? 'true' : undefined}
              className={`h-full shrink-0 text-[0.95rem] font-medium transition-colors duration-300 ${i === active ? 'text-sand' : 'text-foam/55 hover:text-foam'}`}
            >
              {CATEGORY_SHORT[g.cat] || g.cat}
            </button>
          ))}
          {x !== null && (
            <motion.span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-2 left-0 h-1.5 w-1.5 bg-facet"
              initial={false}
              animate={{ x: x - 3, rotate: 45 }}
              transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 380, damping: 30 }}
            />
          )}
        </nav>
        <p className="hidden shrink-0 text-sm text-husk lg:block">Harga dalam ribu rupiah</p>
      </div>
    </div>
  );
}

export default function MenuBook({ groups, onSelect, initialCategory = '' }) {
  const reduce = useReducedMotion();
  const anchors = useMemo(() => groups.map(() => React.createRef()), [groups]);
  const [active, setActive] = useState(0);

  // Lembar aktif: lembar terakhir yang awalnya sudah melewati 35% tinggi layar.
  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const line = window.innerHeight * 0.35;
        let a = 0;
        anchors.forEach((r, i) => {
          if (r.current && r.current.getBoundingClientRect().top <= line) a = i;
        });
        setActive(a);
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
    };
  }, [anchors]);

  const jump = (i) => {
    const el = anchors[i]?.current;
    if (!el) return;
    const y = el.getBoundingClientRect().top + window.scrollY;
    // Saat scroll naik navbar muncul lagi, jadi sisakan ruang untuknya.
    const navH = y < window.scrollY ? parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) * 16 || 0 : 0;
    window.scrollTo({ top: y - TABS_H - navH + 1, behavior: reduce ? 'auto' : 'smooth' });
  };

  useEffect(() => {
    if (!initialCategory) return;
    const i = groups.findIndex((g) => g.cat === initialCategory);
    if (i > 0) requestAnimationFrame(() => jump(i));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groups, initialCategory]);

  return (
    <div className="pb-[var(--section-space)]">
      <Tabs groups={groups} active={active} onJump={jump} reduce={reduce} />
      <div className="relative">
        {groups.map((g, i) => (
          <React.Fragment key={g.cat}>
            <div ref={anchors[i]} aria-hidden="true" />
            <Sheet
              group={g}
              index={i}
              anchorRef={anchors[i]}
              nextAnchorRef={anchors[i + 1]}
              onSelect={onSelect}
              reduce={reduce}
            />
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}
