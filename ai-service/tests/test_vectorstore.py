import hashlib
import re

import pytest

from src.knowledge import build_documents
from src.vectorstore import KnowledgeIndex
from tests.test_knowledge import SAMPLE


def fake(texts):
    out = []
    for t in texts:
        v = [0.0] * 1024
        for w in re.findall(r"\w+", t.lower()):
            v[int(hashlib.md5(w.encode()).hexdigest(), 16) % 1024] += 1.0
        out.append(v)
    return out


@pytest.fixture
def idx(tmp_path):
    return KnowledgeIndex(str(tmp_path / "vs"), embed=fake)


def test_nama_persis(idx):
    idx.rebuild(build_documents(SAMPLE))
    assert "Bakmi Asin/Manis" in idx.retrieve("harga bakmi asin/manis berapa")[0]


def test_rebuild_skip(idx):
    docs = build_documents(SAMPLE)
    assert idx.rebuild(docs) == len(docs)
    assert idx.rebuild(docs) == 0


def test_rebuild_berubah(idx):
    docs = build_documents(SAMPLE)
    idx.rebuild(docs)
    assert idx.rebuild(docs[:-1]) == len(docs) - 1


def test_jauh_ditolak(idx):
    idx.rebuild(build_documents(SAMPLE))
    assert idx.retrieve("zzqx qqqq") == []


def test_search_bentuk(idx):
    idx.rebuild(build_documents(SAMPLE))
    r = idx.search("alamat kedai", k=2)
    assert len(r) == 2 and {"teks", "judul", "jarak"} <= set(r[0])


def test_lazy_embedder_thread_safe(tmp_path, monkeypatch):
    import threading
    from src import vectorstore
    n = []

    def slow():
        import time
        n.append(1)
        time.sleep(0.05)
        return fake
    monkeypatch.setattr(vectorstore, "_default_embed", slow)
    idx = KnowledgeIndex(str(tmp_path / "v"))
    ts = [threading.Thread(target=idx.warm) for _ in range(5)]
    [t.start() for t in ts]
    [t.join() for t in ts]
    assert len(n) == 1


# ---------- nama menu salah ketik (dari retrieval.py tim DS) ----------
from src.vectorstore import mirip_nama  # noqa: E402


def test_mirip_nama_salah_ketik():
    assert mirip_nama("cappuccino", "berapa harga capucino?")
    assert mirip_nama("americano", "americanoo ada?")
    assert mirip_nama("the lost sheep", "thelostsheep masih ada?")


def test_mirip_nama_tidak_asal_cocok():
    assert not mirip_nama("cappuccino", "ada croissant?")
    assert not mirip_nama("americano", "jam buka berapa")
