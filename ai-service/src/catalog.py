import httpx
import logging
from typing import List, Dict, Any
from .config import BACKEND_URL

logger = logging.getLogger("catalog")


async def fetch_catalog() -> Dict[str, Any]:
    """Ambil menu, bestseller, dan event dari backend.

    Mengembalikan {menus, bestsellers, events, ok}; list kosong untuk sumber yang gagal,
    ok = {sumber: bool} menandai sumber yang berhasil diambil.
    Tidak pernah raise.
    """
    urls = {
        "menus": f"{BACKEND_URL}/api/v1/menus",
        "bestsellers": f"{BACKEND_URL}/api/v1/menus/bestsellers?limit=10",
        "events": f"{BACKEND_URL}/api/v1/events?scope=upcoming",
    }
    hasil: Dict[str, Any] = {k: [] for k in urls}
    ok = {k: False for k in urls}
    hasil["ok"] = ok
    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            for key, url in urls.items():
                try:
                    res = await client.get(url)
                    if res.status_code == 200:
                        data = res.json().get("data", [])
                        hasil[key] = data if isinstance(data, list) else []
                        ok[key] = True
                except Exception as e:
                    logger.warning(f"Gagal mengambil {key} dari backend: {e}")
    except Exception as e:
        logger.warning(f"Could not fetch catalog from backend: {e}.")
    return hasil
