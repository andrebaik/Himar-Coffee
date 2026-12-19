import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { MessageCircle, Navigation } from 'lucide-react';
import client from '../api/client.js';
import { getDeliverySettings } from '../api/orders.js';
import HimarWordmark from '../components/fx/HimarWordmark.jsx';
import HimarEmblem from '../components/fx/HimarEmblem.jsx';
import Parallax from '../components/fx/Parallax.jsx';
import SocialLinks from '../components/SocialLinks.jsx';
import WaveDivider from '../components/WaveDivider.jsx';
import HoursList from '../components/HoursList.jsx';
import { getMenuImage } from '../lib/media.js';
import { formatRupiah } from '../lib/format.js';
import { PROFILE } from '../content/profile.js';
import { STORE, MAPS_URL, MAPS_EMBED_URL, WHATSAPP_URL } from '../lib/store.js';

const EASE = [0.16, 1, 0.3, 1];

// Layanan yang bergantung pada setting admin; sisanya selalu tersedia.
const SERVICE_TOGGLE = { delivery: 'delivery_enabled', outoftown: 'out_of_town_enabled' };

// Parallax: kolom bergerak beda kecepatan (ganjil naik, genap turun) dan foto bergeser di dalam bingkainya.
function ParallaxItem({ progress, depth, inner, className, children }) {
  const y = useTransform(progress, [0, 1], [depth, -depth]);
  const imgY = useTransform(progress, [0, 1], [`-${inner}%`, `${inner}%`]);
  return (
    <motion.li style={{ y }} className={className}>
      {children(imgY)}
    </motion.li>
  );
}

function Section({ title, children, className = '' }) {
  return (
    <section className={`wrap pb-[var(--section-space)] ${className}`}>
      <h2 className="headline max-w-[20ch] text-[clamp(2rem,5vw,3.5rem)]">{title}</h2>
      {children}
    </section>
  );
}

export default function Landing() {
  const reduceMotion = useReducedMotion();
  const [menus, setMenus] = useState(null);
  const [delivery, setDelivery] = useState(null);

  useEffect(() => {
    let alive = true;
    client
      .get('/menus?available=true')
      .then((res) => alive && setMenus(res.data.data || []))
      .catch(() => alive && setMenus(null));
    getDeliverySettings()
      .then((data) => alive && setDelivery(data))
      .catch(() => alive && setDelivery(null));
    return () => {
      alive = false;
    };
  }, []);

  const racikanRef = useRef(null);
  const { scrollYProgress: racikanProgress } = useScroll({ target: racikanRef, offset: ['start end', 'end start'] });
  const [isWide, setIsWide] = useState(() => typeof window !== 'undefined' && window.matchMedia('(min-width: 768px)').matches);
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const onChange = (e) => setIsWide(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  const depthFor = (i) => (reduceMotion ? 0 : (i % 2 === 1 ? 1 : -0.4) * (isWide ? 120 : 36));
  const innerShift = reduceMotion ? 0 : 4.5;

  const signatureCount = menus?.filter((m) => m.category === 'Signature Coffee').length ?? 0;
  // Mosaik: menu berfoto, satu per kategori dan tanpa foto kembar, minuman didahulukan.
  const PHOTO_ORDER = ['Signature Coffee', 'Coffee Based', 'Milky Based', 'Main Course', 'Sweet Bites', 'Tea Based', 'Appetizer'];
  const photos = [];
  const seenCat = new Set();
  const seenImg = new Set();
  [...(menus || [])]
    .filter((m) => getMenuImage(m))
    .sort((a, b) => {
      const ra = PHOTO_ORDER.indexOf(a.category);
      const rb = PHOTO_ORDER.indexOf(b.category);
      return (ra === -1 ? 99 : ra) - (rb === -1 ? 99 : rb);
    })
    .forEach((m) => {
      const img = getMenuImage(m);
      if (photos.length < 4 && !seenCat.has(m.category) && !seenImg.has(img)) {
        photos.push(m);
        seenCat.add(m.category);
        seenImg.add(img);
      }
    });

  return (
    <div>
      {/* Hero: satu momen besar, wordmark terungkap sekali */}
      <section className="wrap pb-[var(--section-space)] pt-10 md:pt-16">
        <h1 className="sr-only">Himar Coffee, kedai kopi di {STORE.shortArea}, Garut</h1>
        <Parallax y={[0, 110]} opacity={[1, 0]} offset={['start start', 'end start']}>
          <motion.div
            initial={reduceMotion ? false : { clipPath: 'inset(100% 0 0 0)', y: 40 }}
            animate={{ clipPath: 'inset(0% 0 0 0)', y: 0 }}
            transition={{ duration: 1.1, ease: EASE }}
            className="text-sand"
          >
            <HimarWordmark title="" className="h-auto w-full" />
          </motion.div>
        </Parallax>

        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.7, ease: EASE }}
          className="relative z-10 mt-10 grid gap-8 border-t border-line pt-8 md:grid-cols-[1.3fr_1fr] md:items-end md:gap-12"
        >
          <p className="headline max-w-[24ch] text-[clamp(1.5rem,3.2vw,2.4rem)] leading-tight">{PROFILE.tagline}</p>
          <div className="flex flex-col gap-5 md:items-end">
            <div className="flex flex-wrap gap-3">
              <Link to="/beranda" className="btn-sand min-h-14 px-8 text-lg">
                Masuk ke beranda
              </Link>
              <Link to="/menu" className="btn-ghost min-h-14 px-7">
                Lihat menu
              </Link>
            </div>
          </div>
        </motion.div>
      </section>

      <WaveDivider from="roast" to="crema" shape="pour" />

      {/* Cerita dan nilai di atas warna crema */}
      <div className="bg-crema pt-[var(--section-space)]">
      <section className="wrap grid gap-10 pb-[var(--section-space)] md:grid-cols-[1.2fr_1fr] md:items-center md:gap-16">
        <div>
          <h2 className="headline text-[clamp(2rem,5vw,3.5rem)]">{PROFILE.story.title}</h2>
          <div className="prose-night mt-6 max-w-[60ch] space-y-5 text-lg">
            {PROFILE.story.paragraphs.map((p) => (
              <p key={p.slice(0, 24)}>{p}</p>
            ))}
          </div>
        </div>
        <Parallax y={[120, -120]} rotate={[-10, 10]}>
          <HimarEmblem title="" className="mx-auto w-full max-w-sm text-sand/80" />
        </Parallax>
      </section>

      {/* Nilai */}
      <Section title="Yang kami pegang">
        <div className="mt-10 grid gap-8 md:grid-cols-3 md:gap-10">
          {PROFILE.values.map((v) => (
            <div key={v.title} className="border-t border-line-strong pt-6">
              <h3 className="headline text-2xl">{v.title}</h3>
              <p className="mt-3 leading-7 text-foam/75">{v.body}</p>
            </div>
          ))}
        </div>
      </Section>
      </div>

      <WaveDivider from="crema" to="sand" shape="swirl" />

      {/* Angka nyata dari data menu, ditulis sebagai kalimat */}
      <section className="bg-sand pb-[calc(var(--section-space)*0.75)] pt-[calc(var(--section-space)*0.5)]">
        <div ref={racikanRef} className="wrap">
          <Parallax x={[-60, 60]}>
          <p className="headline max-w-[28ch] text-[clamp(1.75rem,4.4vw,3.25rem)] leading-[1.15] text-roast/75">
            {menus ? (
              <>
                Hari ini ada <span className="display text-roast">{menus.length}</span> menu di daftar kami
                {signatureCount > 0 && (
                  <>
                    , <span className="display text-roast">{signatureCount}</span> di antaranya racikan Signature
                  </>
                )}
                , dan pintu kami terbuka sejak jam <span className="display text-roast">7</span> pagi setiap hari.
              </>
            ) : (
              <>
                Pintu kami terbuka sejak jam <span className="display text-roast">7</span> pagi setiap hari, sampai larut malam.
              </>
            )}
          </p>
          </Parallax>

          {/* Racikan dari bar: foto produk dilebur ke warna pasir, tanpa kartu */}
          {photos.length > 0 && (
            <ul className="mt-14 grid grid-cols-2 gap-x-5 gap-y-10 md:mt-20 md:grid-cols-4 md:gap-x-8">
              {photos.map((menu, i) => (
                <ParallaxItem key={menu.id} progress={racikanProgress} depth={depthFor(i)} inner={innerShift} className={i % 2 === 1 ? 'md:pt-16' : ''}>
                  {(imgY) => (
                  <Link to="/menu" className="group block rounded-[var(--radius-card)] text-roast focus-visible:outline-offset-4">
                    <div className="overflow-hidden bg-sand">
                      <motion.img
                        src={getMenuImage(menu)}
                        alt=""
                        loading="lazy"
                        style={{ y: imgY, scale: reduceMotion ? 1 : 1.1 }}
                        className="aspect-square w-full object-cover mix-blend-multiply"
                      />
                    </div>
                    <div className="mt-4 border-t border-roast/20 pt-3">
                      <p className="text-sm text-roast/60">{menu.category}</p>
                      <h3 className="headline mt-1 text-lg leading-snug [color:inherit] md:text-xl">{menu.name}</h3>
                      <p className="mt-1 text-roast/75">{formatRupiah(menu.price)}</p>
                    </div>
                  </Link>
                  )}
                </ParallaxItem>
              ))}
            </ul>
          )}
          {photos.length > 0 && (
            <Link to="/menu" className="mt-12 inline-flex min-h-12 items-center rounded-full border border-roast/30 px-6 font-semibold text-roast transition-colors hover:bg-roast hover:text-sand">
              Lihat semua {menus.length} menu
            </Link>
          )}
        </div>
      </section>

      <WaveDivider from="sand" to="roast" shape="pour" flip />

      {/* Layanan */}
      <Section title="Cara menikmati Himar">
        <ul className="mt-10 divide-y divide-line border-y border-line">
          {PROFILE.services.map((s) => {
            const flag = SERVICE_TOGGLE[s.key];
            const off = Boolean(flag && delivery && delivery[flag] === false);
            return (
              <li key={s.key} className={`grid gap-2 py-6 sm:grid-cols-[18rem_1fr] sm:gap-10 ${off ? 'opacity-50' : ''}`}>
                <h3 className="headline text-xl md:text-2xl">{s.title}</h3>
                <p className="leading-7 text-foam/75">
                  {s.body}
                  {off && <span className="mt-1 block text-sm text-husk">Sedang tidak tersedia</span>}
                </p>
              </li>
            );
          })}
        </ul>
      </Section>

      {/* Kontak & kemitraan */}
      <Section title="Temui kami">
        <div className="mt-10 grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14">
          <div>
            <dl className="divide-y divide-line border-y border-line">
              <div className="py-5">
                <dt className="text-sm text-husk">Alamat</dt>
                <dd className="headline mt-1 text-xl">{STORE.street}</dd>
                <dd className="text-foam/75">{STORE.area}, {STORE.region}</dd>
              </div>
              <div className="py-5">
                <dt className="text-sm text-husk">Jam buka</dt>
                <dd className="headline mt-1 text-xl">
                  <HoursList timeClassName="text-sand" />
                </dd>
              </div>
              <div className="py-5">
                <dt className="text-sm text-husk">Ikuti kami</dt>
                <dd className="mt-3">
                  <SocialLinks />
                </dd>
              </div>
              <div className="py-5">
                <dt className="text-sm text-husk">{PROFILE.partnership.title}</dt>
                <dd className="mt-1 leading-7 text-foam/75">{PROFILE.partnership.body}</dd>
              </div>
            </dl>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="btn-sand">
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                Hubungi lewat WhatsApp
              </a>
              <a href={MAPS_URL} target="_blank" rel="noopener noreferrer" className="btn-ghost">
                <Navigation className="h-4 w-4" aria-hidden="true" />
                Buka rute
              </a>
            </div>
          </div>
          <div className="overflow-hidden rounded-[var(--radius-sheet)] border border-line bg-crema">
            <iframe
              title="Peta lokasi Himar Coffee Garut"
              src={MAPS_EMBED_URL}
              className="aspect-[4/3] h-full min-h-[20rem] w-full [filter:invert(0.92)_hue-rotate(180deg)_sepia(0.25)_saturate(0.8)]"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
          </div>
        </div>
      </Section>

      {/* Penutup */}
      <section className="wrap pb-[var(--section-space)]">
        <div className="flex flex-col gap-6 rounded-[var(--radius-sheet)] bg-sand p-6 text-roast md:flex-row md:items-center md:justify-between md:p-10">
          <h2 className="display max-w-[16ch] text-[clamp(1.9rem,4.5vw,3.25rem)] [color:inherit]">Sudah kenal? Saatnya pesan.</h2>
          <Link
            to="/beranda"
            className="inline-flex min-h-14 shrink-0 items-center justify-center rounded-full bg-roast px-8 text-lg font-semibold text-sand transition-colors hover:bg-roast-deep"
          >
            Masuk ke beranda
          </Link>
        </div>
      </section>
    </div>
  );
}
