import pytest
from fastapi.testclient import TestClient

from src import config, main, rag


KUNCI = "kunci-uji-123"
H = {"X-Internal-Key": KUNCI}


@pytest.fixture
def c(monkeypatch):
    async def fake_answer(message, intent):
        return None

    monkeypatch.setattr(rag, "answer", fake_answer)
    monkeypatch.setattr(config, "INTERNAL_API_KEY", KUNCI)
    with TestClient(main.app) as client:
        yield client


def test_health(c):
    assert c.get("/health").json() == {"status": "ok"}


def test_kontrak(c):
    r = c.post("/api/v1/chat", json={"session_id": "sess-12345", "message": "buka jam berapa"}, headers=H).json()
    assert set(r) == {"intent", "confidence", "reply"}
    assert r["intent"] == "tanya_jam_buka"


def test_validasi(c):
    assert c.post("/api/v1/chat", json={"session_id": "x", "message": ""}, headers=H).status_code == 422


def test_reindex_kunci(c):
    assert c.post("/api/v1/reindex").status_code == 401


def test_reindex_kunci_benar(c, monkeypatch):
    async def fake_refresh():
        return 0

    monkeypatch.setattr(main, "refresh_index", fake_refresh)
    r = c.post("/api/v1/reindex", headers=H)
    assert r.status_code == 202


BODY = {"session_id": "sess-12345", "message": "halo"}


def test_chat_tanpa_kunci_ditolak(c):
    r = c.post("/api/v1/chat", json=BODY)
    assert r.status_code == 401 and r.json()["detail"]["code"] == "UNAUTHORIZED"


def test_chat_kunci_salah_ditolak(c):
    assert c.post("/api/v1/chat", json=BODY, headers={"X-Internal-Key": "salah"}).status_code == 401


def test_kunci_server_kosong_selalu_tolak(c, monkeypatch):
    monkeypatch.setattr(config, "INTERNAL_API_KEY", "")
    assert c.post("/api/v1/chat", json=BODY, headers={"X-Internal-Key": ""}).status_code == 401


def test_tanpa_cors(c):
    r = c.options("/api/v1/chat", headers={"Origin": "https://situs-lain.com", "Access-Control-Request-Method": "POST"})
    assert "access-control-allow-origin" not in r.headers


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
