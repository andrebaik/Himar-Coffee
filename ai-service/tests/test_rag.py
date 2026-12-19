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


def _backend(monkeypatch, catalog):
    async def fc():
        return catalog
    monkeypatch.setattr(rag, "fetch_catalog", fc)


async def test_backend_mati_index_lama_dipertahankan(capture, monkeypatch):
    idx, _ = capture
    idx.rebuild(build_documents(SAMPLE))
    before = idx.docs_by_jenis("event")
    assert before
    _backend(monkeypatch, {"menus": [], "bestsellers": [], "events": [],
                           "ok": {"menus": False, "bestsellers": False, "events": False}})
    assert await rag.refresh_index() == 0
    assert idx.docs_by_jenis("event") == before
    assert idx.docs_by_jenis("produk")


async def test_backend_mati_setelah_restart_memuat_index_persisten(capture, monkeypatch, tmp_path):
    idx, _ = capture
    idx.rebuild(build_documents(SAMPLE))
    baru = KnowledgeIndex(str(tmp_path / "vs"), embed=fake)  # proses baru, _docs kosong
    monkeypatch.setattr(rag, "get_index", lambda: baru)
    _backend(monkeypatch, {"menus": [], "bestsellers": [], "events": [],
                           "ok": {"menus": False, "bestsellers": False, "events": False}})
    await rag.refresh_index()
    assert baru.docs_by_jenis("event") == idx.docs_by_jenis("event")
    assert baru.docs_by_jenis("produk") == idx.docs_by_jenis("produk")


async def test_index_kosong_backend_mati_tetap_bangun_dokumen_statis(capture, monkeypatch):
    idx, _ = capture
    _backend(monkeypatch, {"menus": [], "bestsellers": [], "events": [],
                           "ok": {"menus": False, "bestsellers": False, "events": False}})
    assert await rag.refresh_index() > 0
    assert idx.has_docs()


async def test_event_gagal_menu_ok_index_ada_tidak_ditimpa(capture, monkeypatch):
    idx, _ = capture
    idx.rebuild(build_documents(SAMPLE))
    before = idx.docs_by_jenis("event")
    cat = dict(SAMPLE, events=[], ok={"menus": True, "bestsellers": True, "events": False})
    _backend(monkeypatch, cat)
    await rag.refresh_index()
    assert idx.docs_by_jenis("event") == before


async def test_refresh_ulang_selama_menu_gagal(monkeypatch):
    calls = []

    async def fc():
        calls.append(1)
        return {"ok": {"menus": len(calls) >= 3}}
    monkeypatch.setattr(rag, "fetch_catalog", fc)
    monkeypatch.setattr(rag, "build_documents", lambda c: [])
    monkeypatch.setattr(rag, "_rebuild_sync", lambda d: 0)
    monkeypatch.setattr(rag, "_siap_sync", lambda: False)
    await rag.refresh_with_retry(jeda=(0, 0, 0))
    assert len(calls) == 3


async def test_warm_walau_hash_sama(capture, monkeypatch):
    idx, _ = capture
    _backend(monkeypatch, dict(SAMPLE, ok={"menus": True, "bestsellers": True, "events": True}))
    warmed = []
    monkeypatch.setattr(idx, "warm", lambda: warmed.append(1))
    await rag.refresh_index()
    await rag.refresh_index()  # hash sama -> rebuild 0
    assert len(warmed) == 2


@pytest.mark.parametrize("q", ["menu non-kopi apa saja?", "ada minuman non kopi?", "minuman yang bukan kopi apa",
                               "aku ga ngopi, ada minuman apa?", "minuman selain kopi dong"])
async def test_pertanyaan_non_kopi_pakai_grup(capture, q):
    from tests.test_knowledge import MENU_CAMPUR
    idx, got = capture
    idx.rebuild(build_documents(MENU_CAMPUR))
    await rag.answer(q, "tanya_menu")
    assert got["ctx"][0].startswith("[Minuman non-kopi")


@pytest.mark.parametrize("q", ["makanannya ada apa aja?", "ada cemilan ga?"])
async def test_pertanyaan_makanan_pakai_grup(capture, q):
    from tests.test_knowledge import MENU_CAMPUR
    idx, got = capture
    idx.rebuild(build_documents(MENU_CAMPUR))
    await rag.answer(q, "tanya_menu")
    assert got["ctx"][0].startswith("[Makanan")


async def test_kopi_biasa_tidak_memicu_grup_non_kopi(capture):
    from tests.test_knowledge import MENU_CAMPUR
    idx, got = capture
    idx.rebuild(build_documents(MENU_CAMPUR))
    await rag.answer("rekomendasi kopi susu", "tanya_menu")
    assert not any(c.startswith("[Minuman non-kopi") for c in got.get("ctx", [])[:1])
