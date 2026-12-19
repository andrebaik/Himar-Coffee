"""Membangun dokumen pengetahuan (untuk RAG) dari katalog live backend + info kedai statis."""
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List

_BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli",
          "Agustus", "September", "Oktober", "November", "Desember"]
_WIB = timezone(timedelta(hours=7))


def rupiah(n: Any) -> str:
    return "Rp" + f"{int(n or 0):,}".replace(",", ".")


def format_wib(iso: str) -> str:
    """'2026-12-12T12:00:00+00:00' -> '12 Desember 2026, 19.00 WIB' (tanpa locale sistem)."""
    try:
        dt = datetime.fromisoformat(str(iso).replace("Z", "+00:00"))
    except ValueError:
        return str(iso)
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    dt = dt.astimezone(_WIB)
    return f"{dt.day} {_BULAN[dt.month - 1]} {dt.year}, {dt.hour:02d}.{dt.minute:02d} WIB"


def _doc(id_: str, jenis: str, judul: str, teks: str) -> Dict[str, str]:
    return {"id": id_, "jenis": jenis, "judul": judul, "teks": teks}


def _produk(m: Dict[str, Any]) -> Dict[str, str]:
    teks = f"{m['name']} termasuk kategori {m.get('category', '')}."
    if m.get("description"):
        teks += f" {m['description'].rstrip('.')}."
    teks += f" Harganya {rupiah(m.get('price'))}."
    varian = []
    for v in m.get("variants") or []:
        extra = v.get("extra_price") or 0
        varian.append(f"{v.get('name')} (+{rupiah(extra)})" if extra > 0 else str(v.get("name")))
    if varian:
        teks += " Varian: " + ", ".join(varian) + "."
    if m.get("is_featured"):
        teks += " Menu ini termasuk menu unggulan Himar Coffee."
    return _doc(f"produk-{m['id']}", "produk", m["name"], teks)


def _kedai() -> List[Dict[str, str]]:
    return [
        _doc("kedai-lokasi-jam", "kedai", "Lokasi dan jam buka Himar Coffee",
             "Himar Coffee Garut berlokasi di Jl. Ahmad Yani No. 202, Kota Wetan, Kec. Garut Kota, "
             "Kabupaten Garut, Jawa Barat 44111. Jam buka: Senin-Kamis 07.00-22.00 WIB, "
             "Jumat-Minggu 07.00-23.00 WIB."),
        _doc("kedai-pemesanan", "kedai", "Cara memesan di Himar Coffee",
             "Pesan lewat website: pilih menu, tambah ke keranjang, lanjut ke checkout, lalu bayar "
             "online via Midtrans (QRIS, e-wallet, Virtual Account, kartu). Bisa juga memilih "
             "Pesan via WhatsApp dari keranjang."),
        _doc("kedai-delivery", "kedai", "Pengambilan pesanan dan Himar Delivery",
             "Ambil di kedai gratis tanpa minimum order. Himar Delivery ongkir Rp8.000 untuk area "
             "Garut, minimum subtotal Rp30.000; kategori Signature Coffee dihitung 2x untuk "
             "memenuhi minimum."),
    ]


# Pengelompokan dibaca dari nama kategori dan deskripsi di database, jadi menu baru
# di kategori yang sudah ada otomatis ikut. Kategori "Additional" (tambahan) diabaikan.
_KATA_MINUMAN = ("coffee", "kopi", "milky", "tea", "teh", "drink", "mojito", "mocktail", "juice", "jus", "soda", "squash")
_KATA_MAKANAN = ("course", "bites", "appetizer", "snack", "food", "makanan", "dessert", "pastry", "rice", "noodle")
_KATA_KOPI = ("coffee", "kopi", "espresso", "latte", "cappuccino", "americano")


def _kelompok(m: Dict[str, Any]) -> str | None:
    kat = (m.get("category") or "").lower()
    if any(k in kat for k in _KATA_MINUMAN):
        teks = f"{kat} {m.get('name', '')} {m.get('description') or ''}".lower()
        return "kopi" if any(k in teks for k in _KATA_KOPI) else "non-kopi"
    if any(k in kat for k in _KATA_MAKANAN):
        return "makanan"
    return None


_GRUP = {
    "non-kopi": ("grup-minuman-non-kopi", "Minuman non-kopi (tanpa kopi)"),
    "kopi": ("grup-minuman-kopi", "Minuman kopi"),
    "makanan": ("grup-makanan", "Makanan dan camilan"),
}


def _dokumen_grup(tersedia: List[Dict[str, Any]]) -> List[Dict[str, str]]:
    per_grup: Dict[str, Dict[str, List[Dict[str, Any]]]] = {}
    for m in tersedia:
        g = _kelompok(m)
        if g:
            per_grup.setdefault(g, {}).setdefault(m.get("category") or "Lainnya", []).append(m)
    docs = []
    for g, (id_, judul) in _GRUP.items():
        if g not in per_grup:
            continue
        bagian = [f"{kat}: " + ", ".join(f"{i['name']} ({rupiah(i.get('price'))})" for i in items)
                  for kat, items in per_grup[g].items()]
        n = sum(len(v) for v in per_grup[g].values())
        docs.append(_doc(id_, "grup", judul, f"Semua {judul.lower()} di Himar Coffee ({n} menu). " + "; ".join(bagian) + "."))
    return docs


def build_documents(catalog: Dict[str, List[Dict[str, Any]]]) -> List[Dict[str, str]]:
    """Kembalikan list {id, jenis, judul, teks}. Dokumen kedai selalu ada."""
    docs: List[Dict[str, str]] = []
    tersedia = [m for m in catalog.get("menus") or [] if m.get("is_available", True)]
    docs += [_produk(m) for m in tersedia]

    per_kat: Dict[str, List[Dict[str, Any]]] = {}
    for m in tersedia:
        per_kat.setdefault(m.get("category") or "Lainnya", []).append(m)
    for kat, items in per_kat.items():
        harga = [int(i.get("price") or 0) for i in items]
        teks = (f"Kategori {kat} berisi: " + ", ".join(i["name"] for i in items) +
                f". Harga mulai {rupiah(min(harga))} sampai {rupiah(max(harga))}.")
        docs.append(_doc(f"kategori-{kat.lower().replace(' ', '-')}", "kategori", f"Kategori {kat}", teks))
    docs += _dokumen_grup(tersedia)

    bs = (catalog.get("bestsellers") or [])[:10]
    if bs:
        baris = [f"{i}. {b.get('name')} (terjual {b.get('total_sold', 0)})" for i, b in enumerate(bs, 1)]
        docs.append(_doc("bestseller", "bestseller", "Menu terlaris Himar Coffee",
                         "Menu paling laris: " + "; ".join(baris) + "."))

    for e in catalog.get("events") or []:
        teks = f"{e.get('title')} diadakan pada {format_wib(e.get('event_date', ''))}"
        if e.get("location"):
            teks += f" di {e['location']}"
        teks += "."
        if e.get("description"):
            teks += f" {e['description']}"
        docs.append(_doc(f"event-{e['id']}", "event", e["title"], teks))

    return docs + _kedai()
