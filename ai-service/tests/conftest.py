import os

import pytest

os.environ.setdefault("AI_SKIP_STARTUP_INDEX", "1")


@pytest.fixture
def anyio_backend():
    return "asyncio"


@pytest.fixture(autouse=True)
def _tanpa_kunci_llm_asli(monkeypatch):
    """Tes tidak boleh memakai kunci dari .env asli: tanpa ini, cadangan Groq/Gemini bisa
    memanggil API sungguhan. Tes yang butuh kunci mengisinya sendiri lewat monkeypatch."""
    from src import config
    for nama in ("GROQ_API_KEY", "GROQ_API_KEYS", "GEMINI_API_KEY", "LLM_PROVIDER"):
        monkeypatch.setattr(config, nama, "")
