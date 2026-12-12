// Cari menu katalog yang disebut di jawaban barista, urut sesuai kemunculan di teks.
// Nama terpanjang dicocokkan dulu supaya "Coffee Latte" tidak terbaca sebagai "Latte".
// Kategori Additional dilewati: nama seperti "Nasi" atau "Telur" terlalu umum di kalimat.
const WORD = /[\p{L}\p{N}]/u;
const isWordChar = (c) => Boolean(c) && WORD.test(c);

export function findMentionedMenus(text, menus) {
  if (!text || !Array.isArray(menus) || menus.length === 0) return [];
  const hay = text.toLowerCase();
  const taken = new Uint8Array(hay.length);
  const found = [];

  const candidates = menus
    .filter((m) => m?.name && m.category !== 'Additional' && m.name.trim().length >= 4)
    .sort((a, b) => b.name.trim().length - a.name.trim().length);

  for (const menu of candidates) {
    const needle = menu.name.trim().toLowerCase();
    for (let i = hay.indexOf(needle); i !== -1; i = hay.indexOf(needle, i + 1)) {
      const end = i + needle.length;
      if (isWordChar(hay[i - 1]) || isWordChar(hay[end])) continue;
      if (taken.subarray(i, end).some(Boolean)) continue;
      taken.fill(1, i, end);
      found.push({ menu, at: i });
      break;
    }
  }

  return found.sort((a, b) => a.at - b.at).map((f) => f.menu);
}
