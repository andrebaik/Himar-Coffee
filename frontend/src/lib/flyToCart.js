// Animasi foto menu kecil yang terbang melengkung dari tombol "Tambah ke pesanan"
// ke tombol Pesanan di header. Mengembalikan Promise yang selesai saat foto sampai,
// supaya item baru masuk keranjang (badge + notifikasi) tepat ketika foto mendarat.

const FLY_SIZE = 56;
const DURATION_MS = 700;
const STEPS = 24;
const FALLBACK_IMAGE = '/logo/himar-emblem.webp';

const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Ada dua header (biasa dan sticky). Ambil tombol Pesanan yang benar-benar terlihat di layar.
export const findOrderButton = () =>
  [...document.querySelectorAll('.craft-order-btn')].find((button) => {
    if (button.offsetParent === null) return false;
    const rect = button.getBoundingClientRect();
    return rect.bottom > 0 && rect.top < window.innerHeight;
  });

const center = (rect) => ({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });

function bumpOrderButton(button) {
  button.animate(
    [
      { transform: 'scale(1)' },
      { transform: 'scale(1.1)' },
      { transform: 'scale(0.96)' },
      { transform: 'scale(1)' },
    ],
    { duration: 380, easing: 'ease-out' }
  );
}

export function flyToCart(fromElement, imageUrl) {
  const target = findOrderButton();
  if (!fromElement || !target || prefersReducedMotion() || typeof Element.prototype.animate !== 'function') {
    return Promise.resolve();
  }

  const start = center(fromElement.getBoundingClientRect());
  const end = center(target.getBoundingClientRect());
  // Titik kendali kurva: sedikit ke kiri dan di atas jalur lurus, supaya geraknya melengkung
  const control = {
    x: (start.x + end.x) / 2 - 60,
    y: Math.min(start.y, end.y) - 120,
  };

  const flyer = document.createElement('div');
  flyer.className = 'himar-fly-to-cart';
  flyer.setAttribute('aria-hidden', 'true');
  const img = document.createElement('img');
  img.src = imageUrl || FALLBACK_IMAGE;
  img.alt = '';
  img.onerror = () => {
    img.onerror = null;
    img.src = FALLBACK_IMAGE;
  };
  flyer.appendChild(img);
  document.body.appendChild(flyer);

  const frames = [];
  for (let i = 0; i <= STEPS; i += 1) {
    const t = i / STEPS;
    const u = 1 - t;
    const x = u * u * start.x + 2 * u * t * control.x + t * t * end.x - FLY_SIZE / 2;
    const y = u * u * start.y + 2 * u * t * control.y + t * t * end.y - FLY_SIZE / 2;
    const scale = 1 - 0.7 * t;
    frames.push({
      transform: `translate(${x}px, ${y}px) scale(${scale})`,
      opacity: t > 0.9 ? 0.3 : 1,
    });
  }

  return new Promise((resolve) => {
    const animation = flyer.animate(frames, {
      duration: DURATION_MS,
      easing: 'cubic-bezier(0.45, 0, 0.3, 1)',
      fill: 'forwards',
    });
    const finish = () => {
      flyer.remove();
      bumpOrderButton(target);
      resolve();
    };
    animation.onfinish = finish;
    animation.oncancel = finish;
  });
}
