import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { formatRupiah } from '../../lib/format.js';
import { getMenuImage } from '../../lib/media.js';
import { useDragScroll } from '../../lib/useDragScroll.js';

const DEFAULT_DESCRIPTION = 'Racikan khas Himar Coffee Garut yang dibuat segar untuk dinikmati pelan.';

/**
 * Komposisi rasa dibaca dari deskripsi menu ("60% kopi ... dan 40% ekstrak buah beri."),
 * jadi selalu ikut isi admin. Hanya dipakai bila ada tepat dua bagian berjumlah 100%.
 */
function parseBlend(description = '') {
  const parts = [...description.matchAll(/(\d{1,3})%\s+([^.,;%\d]+)/g)].map((match) => ({
    percent: Number(match[1]),
    label: match[2].trim(),
  }));
  if (parts.length !== 2 || parts[0].percent + parts[1].percent !== 100) return null;
  // Bagian pertama cukup kata intinya ("kopi"), sisanya kalimat penjelas
  return [{ ...parts[0], label: parts[0].label.split(/\s+/)[0] }, parts[1]];
}

// Foto produk; tanpa foto (atau gagal dimuat) tampil logo Himar di latar yang sama dengan foto botol
function SignaturePhoto({ menu }) {
  const [hasError, setHasError] = useState(false);
  const photo = getMenuImage(menu);

  return (
    <div className="craft-signature-photo" aria-hidden="true">
      {photo && !hasError ? (
        <img src={photo} alt="" loading="lazy" onError={() => setHasError(true)} />
      ) : (
        <img className="is-emblem" src="/logo/himar-emblem.webp" alt="" loading="lazy" />
      )}
    </div>
  );
}

/**
 * Menu Signature di beranda versi HP (gayanya di mobile.css): menu pertama tampil besar
 * sebagai pilihan barista, sisanya kartu kecil yang digeser ke samping.
 */
export default function CraftSignatureMobile({ menus, onSelectMenu }) {
  const [featured, ...others] = menus;
  const sideRef = useDragScroll();
  const featuredBlend = parseBlend(featured.description);
  // Komposisi sudah tampil sebagai garis, jadi deskripsi cukup kalimat setelahnya
  const featuredNote = featuredBlend
    ? featured.description.split(/\.\s+/).slice(1).join('. ')
    : featured.description || DEFAULT_DESCRIPTION;

  return (
    <div className={`craft-signature-layout ${others.length === 0 ? 'is-single' : ''}`}>
      <button
        type="button"
        onClick={() => onSelectMenu(featured)}
        aria-label={`Pesan menu ${featured.name}, ${formatRupiah(featured.price)}`}
        className="craft-signature-card is-featured smoove"
        data-minwidth="769"
        data-offset="15%"
      >
        <SignaturePhoto menu={featured} />
        <span className="craft-signature-body">
          <span className="craft-signature-kicker">Pilihan Barista</span>
          <span className="craft-signature-name">{featured.name}</span>

          {featuredBlend && (
            <span className="craft-signature-blend">
              <span className="craft-signature-blend-bar">
                {featuredBlend.map((part) => (
                  <span key={part.label} style={{ width: `${part.percent}%` }} />
                ))}
              </span>
              <span className="craft-signature-blend-labels">
                {featuredBlend.map((part) => (
                  <span key={part.label}>
                    <strong>{part.percent}%</strong> {part.label}
                  </span>
                ))}
              </span>
            </span>
          )}

          {featuredNote && <span className="craft-signature-desc">{featuredNote}</span>}

          <span className="craft-signature-buy">
            <span className="craft-signature-price">{formatRupiah(featured.price)}</span>
            <span className="craft-signature-cta">
              Pesan
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </span>
          </span>
        </span>
      </button>

      {others.length > 0 && (
        <div ref={sideRef} className="craft-signature-side">
          {others.map((menu, index) => {
            const blend = parseBlend(menu.description);
            return (
              <button
                key={menu.id}
                type="button"
                onClick={() => onSelectMenu(menu)}
                aria-label={`Pesan menu ${menu.name}, ${formatRupiah(menu.price)}`}
                className="craft-signature-card smoove"
                data-delay={String(100 + (index % 2) * 120)}
                data-minwidth="769"
                data-offset="15%"
              >
                <SignaturePhoto menu={menu} />
                <span className="craft-signature-body">
                  <span className="craft-signature-name">{menu.name}</span>
                  <span className="craft-signature-desc">
                    {blend
                      ? blend.map((part) => `${part.percent}% ${part.label}`).join(' · ')
                      : menu.description || DEFAULT_DESCRIPTION}
                  </span>
                  <span className="craft-signature-price">{formatRupiah(menu.price)}</span>
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
