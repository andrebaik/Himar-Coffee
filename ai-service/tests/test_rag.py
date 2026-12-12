import pytest

from src import rag
from src.knowledge import build_documents
from tests.test_knowledge import SAMPLE
from tests.test_vectorstore import fake
from src.vectorstore import KnowledgeIndex

pytestmark = pytest.mark.anyio


@pytest.fixture
def capture(monkeypatch, tmp_path):
    got = {}

    async def gen(q, ctx, intent):
        got["ctx"] = ctx
        return "ok"

    monkeypatch.setattr(rag, "generate", gen)
    idx = KnowledgeIndex(str(tmp_path / "vs"), embed=fake)
    monkeypatch.setattr(rag, "get_index", lambda: idx)
    return idx, got


async def test_event(capture):
    idx, got = capture
    docs = build_documents(SAMPLE)
    assert any(d["jenis"] == "event" for d in docs)
    idx.rebuild(docs)
    await rag.answer("ada event apa", "tanya_event")
    assert got["ctx"] and all(c.startswith("[") for c in got["ctx"])
    assert got["ctx"] == idx.docs_by_jenis("event")[:3]


async def test_tanpa_event(capture):
    idx, got = capture
    idx.rebuild([d for d in build_documents(SAMPLE) if d["jenis"] != "event"])
    await rag.answer("ada event apa", "tanya_event")
    assert got["ctx"] == [rag.TANPA_EVENT]


async def test_favorit(capture):
    idx, got = capture
    docs = build_documents(SAMPLE)
    assert any(d["jenis"] == "bestseller" for d in docs)
    idx.rebuild(docs)
    await rag.answer("rekomendasi kopi", "tanya_menu_favorit")
    assert got["ctx"][0] == idx.docs_by_jenis("bestseller")[0]
    assert len(got["ctx"]) <= 3 and len(set(got["ctx"])) == len(got["ctx"])


async def test_kategori_signature(capture):
    idx, got = capture
    docs = build_documents(SAMPLE) + [
        {"id": "kategori-signature-coffee", "jenis": "kategori", "judul": "Kategori Signature Coffee",
         "teks": "Kategori Signature Coffee berisi: Americano."}]
    idx.rebuild(docs)
    await rag.answer("menu signature apa saja", "tanya_menu")
    assert got["ctx"][0].startswith("[Kategori Signature Coffee]")
    assert len(got["ctx"]) <= 3
