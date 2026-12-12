"""Pipeline RAG: retrieve konteks dari index, lalu generate jawaban lewat LLM."""
import asyncio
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


async def answer(message: str, intent: str) -> str | None:
    context = await asyncio.to_thread(get_index().retrieve, message)
    if not context:
        return None
    return await generate(message, context, intent)
