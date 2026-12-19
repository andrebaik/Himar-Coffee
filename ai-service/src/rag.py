"""Pipeline RAG: retrieve konteks dari index, lalu generate jawaban lewat LLM."""
import asyncio
import re
import logging

from .catalog import fetch_catalog
from .knowledge import build_documents
from .llm import generate
from .vectorstore import get_index

logger = logging.getLogger("rag")


_refresh_lock = asyncio.Lock()
RETRY_JEDA = (2, 5, 10)


def _rebuild_sync(docs: list) -> int:
    idx = get_index()
    n = idx.rebuild(docs)
    idx.warm()  # muat model embedding sekarang, walau hash tidak berubah
    return n


def _siap_sync() -> bool:
    idx = get_index()
    ada = idx.has_docs()
    idx.warm()
    return ada


async def _refresh() -> tuple[int, bool]:
    """fetch katalog -> build dokumen -> rebuild index. Tidak pernah raise.

    Bila ada sumber katalog yang gagal dan index sudah berisi, index lama dipertahankan
    (tidak ditimpa katalog kosong). Index kosong tetap dibangun agar dokumen kedai ada.
    """
    async with _refresh_lock:
        try:
            menu_ok = True
            catalog = await fetch_catalog()
            ok = catalog.get("ok") or {}
            menu_ok = ok.get("menus", True)
            if not all(ok.get(k, True) for k in ("menus", "bestsellers", "events")):
                if await asyncio.to_thread(_siap_sync):
                    logger.warning("Katalog backend tidak lengkap (%s); index lama dipertahankan", ok)
                    return 0, menu_ok
            docs = build_documents(catalog)
            n = await asyncio.to_thread(_rebuild_sync, docs)
            logger.info("Index pengetahuan siap (%d dokumen diindeks ulang)", n)
            return n, menu_ok
        except Exception as e:
            logger.warning("refresh_index gagal (%s): %s", type(e).__name__, e)
            return 0, False


async def refresh_index() -> int:
    return (await _refresh())[0]


async def refresh_with_retry(jeda=None) -> int:
    """Refresh saat startup; ulangi (2s, 5s, 10s) selama menu gagal diambil dari backend."""
    jeda = RETRY_JEDA if jeda is None else jeda
    n, menu_ok = await _refresh()
    for d in jeda:
        if menu_ok:
            break
        await asyncio.sleep(d)
        n, menu_ok = await _refresh()
    return n


# Pertanyaan yang menyebut satu kelompok menu utuh: dokumen grup (berisi semua menu
# kelompok itu dari database) ditaruh paling depan agar jawaban tidak hanya 1-2 menu.
_POLA_GRUP = [
    ("Minuman non-kopi", re.compile(r"\b(non|tanpa|bukan|selain|ga|gak|nggak|ngga|tidak|gk|g)\s*-?\s*(kopi|ngopi|coffee)\b")),
    ("Makanan", re.compile(r"\b(makanan\w*|makan|cemilan\w*|camilan\w*|snack|nyemil|ngemil)\b")),
]

TANPA_EVENT = "[Event] Belum ada jadwal event mendatang yang diterbitkan. Pantau halaman Event di website."


def _context_sync(message: str, intent: str, k: int = 3) -> list[str]:
    idx = get_index()
    if intent == "tanya_event":
        events = idx.docs_by_jenis("event")
        return events[:3] or [TANPA_EVENT]  # urutan katalog (upcoming)
    depan = idx.docs_by_jenis("bestseller")[:1] if intent == "tanya_menu_favorit" else []
    kata = set(re.findall(r"\w+", message.lower()))
    kategori = []
    for d in idx.docs_by_jenis("kategori"):
        nama = d[1:].split("]", 1)[0].removeprefix("Kategori ").strip()
        awal = nama.split()[0].lower() if nama else ""
        if len(awal) >= 5 and awal in kata:
            kategori.append(d)
    teks = message.lower()
    grup = [d for d in idx.docs_by_jenis("grup")
            if any(p.search(teks) and d.startswith("[" + judul) for judul, p in _POLA_GRUP)]
    context = grup + [d for d in kategori + depan if d not in grup]
    for t in idx.retrieve(message, k):
        if t not in context:
            context.append(t)
    return context[:k]


async def answer(message: str, intent: str) -> str | None:
    context = await asyncio.to_thread(_context_sync, message, intent)
    if not context:
        return None
    return await generate(message, context, intent)
