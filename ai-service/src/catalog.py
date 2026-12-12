import httpx
import logging
from typing import List, Dict, Any
from .config import BACKEND_URL

logger = logging.getLogger("catalog")

_menus_cache: List[Dict[str, Any]] = []
_bestsellers_cache: List[Dict[str, Any]] = []
_events_cache: List[Dict[str, Any]] = []


async def fetch_catalog():
    global _menus_cache, _bestsellers_cache, _events_cache
    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            # Fetch menus
            menu_res = await client.get(f"{BACKEND_URL}/api/v1/menus")
            if menu_res.status_code == 200:
                _menus_cache = menu_res.json().get("data", [])
                logger.info(f"Loaded {len(_menus_cache)} menus into cache.")

            # Fetch best sellers (sales + paid online orders)
            bs_res = await client.get(f"{BACKEND_URL}/api/v1/menus/bestsellers?limit=10")
            if bs_res.status_code == 200:
                _bestsellers_cache = bs_res.json().get("data", [])
                logger.info(f"Loaded {len(_bestsellers_cache)} bestsellers into cache.")

            # Fetch upcoming events
            event_res = await client.get(f"{BACKEND_URL}/api/v1/events?scope=upcoming")
            if event_res.status_code == 200:
                _events_cache = event_res.json().get("data", [])
                logger.info(f"Loaded {len(_events_cache)} events into cache.")
    except Exception as e:
        logger.warning(f"Could not fetch catalog from backend: {e}. Using fallback defaults.")


async def ensure_catalog_loaded():
    if not _menus_cache:
        await fetch_catalog()


def get_catalog_context() -> str:
    lines = ["--- DATA KATALOG HIMAR COFFEE GARUT ---"]

    if _bestsellers_cache:
        lines.append("\n[Menu Paling Laris / Best Seller (Berdasarkan Data Order & Penjualan)]")
        for idx, item in enumerate(_bestsellers_cache, start=1):
            cat = f" ({item.get('category')})" if item.get("category") else ""
            lines.append(
                f"{idx}. {item.get('name')}{cat} — terjual {item.get('total_sold', 0)} porsi/cup"
            )

    if _menus_cache:
        lines.append("\n[Daftar Menu Tersedia]")
        for m in _menus_cache:
            if not m.get("is_available", True):
                continue
            featured = " (UNGGULAN SIGNATURE)" if m.get("is_featured") else ""
            price_str = f"Rp{m.get('price', 0):,}".replace(",", ".")
            variants = ", ".join(
                [
                    f"{v.get('name')} (+Rp{v.get('extra_price', 0):,})".replace(",", ".")
                    if v.get("extra_price", 0) > 0
                    else v.get("name")
                    for v in m.get("variants", [])
                ]
            )
            var_str = f" | Varian: {variants}" if variants else ""
            desc = f" - {m.get('description')}" if m.get("description") else ""
            lines.append(
                f"- {m.get('name')}{featured} ({m.get('category')}): {price_str}{var_str}{desc}"
            )
    else:
        lines.append("\n[Daftar Menu Default]")
        lines.append("- The Lost Sheep (UNGGULAN, Signature Coffee): Rp35.000 | Varian: Cold - Kopi dengan ekstrak buah beri")
        lines.append("- Merry Gloss (UNGGULAN, Signature Coffee): Rp35.000 | Varian: Cold - Kopi dengan nuansa bourbon")
        lines.append("- Americano (Coffee Based): Rp16.000 | Varian: Hot, Cold")
        lines.append("- Matcha Milky (Milky Based): Rp23.000 | Varian: Hot, Cold")

    if _events_cache:
        lines.append("\n[Jadwal Event Mendatang]")
        for e in _events_cache:
            lines.append(
                f"- {e.get('title')} pada {e.get('event_date')} di {e.get('location', 'Himar Coffee')}"
            )
    else:
        lines.append("\n[Jadwal Event]")
        lines.append("- Belum ada jadwal event mendatang yang diterbitkan saat ini. Pantau terus halaman Event kami.")

    lines.append("\n[Cara Pemesanan & Himar Delivery]")
    lines.append("- Pemesanan utama dilakukan langsung di website: pilih menu di halaman Menu -> tambah ke keranjang -> Lanjut ke Checkout -> bayar online via Midtrans (QRIS, GoPay/e-wallet, Virtual Account, kartu).")
    lines.append("- Metode ambil: (1) Ambil di kedai (Pickup, tanpa minimum order, gratis ongkir) atau (2) Himar Delivery (ongkir flat Rp8.000 untuk area Garut, minimum subtotal Rp30.000; khusus kategori Signature Coffee nilainya dihitung 2x lipat untuk memenuhi syarat minimum order; bisa set titik lokasi Google Maps saat checkout).")
    lines.append("- Fallback: jika pelanggan ingin bertanya manual atau tidak ingin bayar online, tersedia juga opsi 'Pesan via WhatsApp' di keranjang.")

    lines.append("\n[Lokasi & Jam Buka]")
    lines.append("- Himar Coffee Garut berlokasi di Jl. Ahmad Yani No. 202, Kota Wetan, Kec. Garut Kota, Kabupaten Garut, Jawa Barat 44111. Jam buka (sama dengan jam layanan pesan online): Senin-Kamis 07.00 - 22.00 WIB, Jumat-Minggu 07.00 - 23.00 WIB.")

    return "\n".join(lines)
