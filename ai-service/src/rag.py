"""Pipeline RAG: retrieve konteks dari index, lalu generate jawaban lewat LLM."""
import asyncio
import re
import logging

from .catalog import fetch_catalog
from .knowledge import build_documents
from .llm import generate
from .vectorstore import get_index

logger = logging.getLogger("rag")


def _rebuild_sync(docs: list) -> int:
    return get_index().rebuild(docs)


async def refresh_index() -> int:
    """fetch katalog -> build dokumen -> rebuild index. Tidak pernah raise."""
    try:
        catalog = await fetch_catalog()
        docs = build_documents(catalog)
        n = await asyncio.to_thread(_rebuild_sync, docs)
        logger.info("Index pengetahuan siap (%d dokumen diindeks ulang)", n)
        return n
    except Exception as e:
        logger.warning("refresh_index gagal (%s): %s", type(e).__name__, e)
        return 0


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
    context = kategori + [d for d in depan if d not in kategori]
    for t in idx.retrieve(message, k):
        if t not in context:
            context.append(t)
    return context[:k]


async def answer(message: str, intent: str) -> str | None:
    context = await asyncio.to_thread(_context_sync, message, intent)
    if not context:
        return None
    return await generate(message, context, intent)
