import emblemRaw from '../../assets/brand/himar-emblem.svg?raw';
import wordRaw from '../../assets/brand/himar-word.svg?raw';

function parse(raw) {
  const viewBox = raw.match(/viewBox="([^"]+)"/)?.[1] ?? '0 0 100 100';
  const d = [...raw.matchAll(/ d="([^"]+)"/g)].map((m) => m[1]).join(' ');
  return { viewBox, d };
}

const emblem = parse(emblemRaw);
const word = parse(wordRaw);

// Pecah menjadi sub-path agar tiap garis "digambar" bersamaan (dash per path).
// Potrace menulis lubang (counter) sebagai sub-path berikutnya; dengan fill-rule
// evenodd per grup bentuk luar + lubangnya tetap benar karena dikelompokkan per "M" luar.
function splitSubpaths(d) {
  return d
    .split(/(?=M )/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export const EMBLEM_VIEWBOX = emblem.viewBox;
export const EMBLEM_D = emblem.d;
export const EMBLEM_SUBPATHS = splitSubpaths(emblem.d);
export const WORD_VIEWBOX = word.viewBox;
export const WORD_D = word.d;
