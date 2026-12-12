import httpx
import logging
from typing import List, Dict, Any
from .config import BACKEND_URL

logger = logging.getLogger("catalog")


async def fetch_catalog() -> Dict[str, List[Dict[str, Any]]]:
    """Ambil menu, bestseller, dan event dari backend.

    Mengembalikan {menus, bestsellers, events}; list kosong untuk sumber yang gagal.
    Tidak pernah raise.
    """
    urls = {
        "menus": f"{BACKEND_URL}/api/v1/menus",
        "bestsellers": f"{BACKEND_URL}/api/v1/menus/bestsellers?limit=10",
        "events": f"{BACKEND_URL}/api/v1/events?scope=upcoming",
    }
    hasil: Dict[str, List[Dict[str, Any]]] = {k: [] for k in urls}
    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            for key, url in urls.items():
                try:
                    res = await client.get(url)
                    if res.status_code == 200:
                        data = res.json().get("data", [])
                        hasil[key] = data if isinstance(data, list) else []
                except Exception as e:
                    logger.warning(f"Gagal mengambil {key} dari backend: {e}")
    except Exception as e:
        logger.warning(f"Could not fetch catalog from backend: {e}.")
    return hasil
