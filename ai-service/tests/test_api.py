import pytest
from fastapi.testclient import TestClient

from src import main, rag


@pytest.fixture
def c(monkeypatch):
    async def fake_answer(message, intent):
        return None

    monkeypatch.setattr(rag, "answer", fake_answer)
    with TestClient(main.app) as client:
        yield client


def test_health(c):
    assert c.get("/health").json() == {"status": "ok"}


def test_kontrak(c):
    r = c.post("/api/v1/chat", json={"session_id": "sess-12345", "message": "buka jam berapa"}).json()
    assert set(r) == {"intent", "confidence", "reply"}
    assert r["intent"] == "tanya_jam_buka"


def test_validasi(c):
    assert c.post("/api/v1/chat", json={"session_id": "x", "message": ""}).status_code == 422


def test_reindex_kunci(c):
    assert c.post("/api/v1/reindex").status_code == 401


def test_reindex_kunci_benar(c, monkeypatch):
    async def fake_refresh():
        return 0

    monkeypatch.setattr(main, "refresh_index", fake_refresh)
    r = c.post("/api/v1/reindex", headers={"X-Internal-Key": main.INTERNAL_API_KEY})
    assert r.status_code == 202


def test_konfigurasi_dan_balasan():
    import pathlib
    from src import config
    from src.router import _data
    assert "himar_internal_2024" not in pathlib.Path(config.__file__).read_text()
    assert "diteruskan" not in _data()["balasan_tetap"]["keluhan"]
    assert "WhatsApp" in _data()["balasan_tetap"]["keluhan"]
    root = pathlib.Path(__file__).resolve().parent.parent
    assert "src.main:app" in (root / "src" / "main.py").read_text()
    assert "chown" in (root / "Dockerfile").read_text()
