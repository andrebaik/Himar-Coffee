import asyncio

import pytest

from src import config, llm

pytestmark = pytest.mark.anyio


def test_prompt():
    m = llm.build_messages("harga americano?", ["[Americano] ... Rp16.000"], "tanya_harga")
    assert m[0]["role"] == "system" and "kak" in m[0]["content"]
    assert "KONTEKS" in m[0]["content"]
    assert sum(x["role"] == "assistant" for x in m) >= 3
    assert m[-1]["role"] == "user"
    assert "Rp16.000" in m[-1]["content"] and "KONTEKS:" in m[-1]["content"]
    assert "harga americano?" in m[-1]["content"]


def test_fallback_strip_label_top2():
    out = llm.fallback_from_context(["[A] teks A", "[B] teks B", "[C] teks C"])
    assert out.startswith("Maaf kak, asisten AI sedang sibuk")
    assert "teks A" in out and "teks B" in out and "teks C" not in out
    assert "[A]" not in out


class RateLimit(Exception):
    pass


async def test_429_fallback(monkeypatch):
    async def boom(messages):
        raise RateLimit("429")

    monkeypatch.setattr(config, "LLM_PROVIDER", "groq")
    monkeypatch.setattr(llm, "_call_groq", boom)
    out = await llm.generate("q", ["[A] teks A"], "tanya_menu")
    assert out.startswith("Maaf kak, asisten AI sedang sibuk") and "teks A" in out


async def test_timeout(monkeypatch):
    async def sleeper(messages):
        await asyncio.sleep(30)

    monkeypatch.setattr(config, "LLM_PROVIDER", "groq")
    monkeypatch.setattr(llm, "_call_groq", sleeper)
    monkeypatch.setattr(config, "LLM_TIMEOUT_S", 0.1)
    assert "sedang sibuk" in await llm.generate("q", ["[A] x"], "tanya_menu")


async def test_jawaban_kosong_fallback(monkeypatch):
    async def ret(messages):
        return "   "

    monkeypatch.setattr(config, "LLM_PROVIDER", "groq")
    monkeypatch.setattr(llm, "_call_groq", ret)
    assert "sedang sibuk" in await llm.generate("q", ["[A] x"], "tanya_menu")


async def test_kunci_kosong_fallback(monkeypatch):
    monkeypatch.setattr(config, "LLM_PROVIDER", "groq")
    monkeypatch.setattr(config, "GROQ_API_KEY", "")
    out = await llm.generate("q", ["[A] teks A"], "tanya_menu")
    assert "sedang sibuk" in out and "teks A" in out


def test_provider_otomatis(monkeypatch):
    monkeypatch.setattr(config, "LLM_PROVIDER", "")
    monkeypatch.setattr(config, "GEMINI_API_KEY", "g-key")
    assert llm.provider() == "gemini"
    monkeypatch.setattr(config, "GEMINI_API_KEY", "")
    assert llm.provider() == "groq"
    monkeypatch.setattr(config, "LLM_PROVIDER", "groq")
    monkeypatch.setattr(config, "GEMINI_API_KEY", "g-key")
    assert llm.provider() == "groq"


def test_format_gemini():
    m = llm.build_messages("harga americano?", ["[Americano] Rp16.000"], "tanya_harga")
    system, contents = llm.to_gemini(m)
    assert system == llm.SYSTEM_PROMPT
    assert [c["role"] for c in contents][:2] == ["user", "model"]
    assert contents[-1]["role"] == "user" and "harga americano?" in contents[-1]["parts"][0]["text"]
    assert all(c["role"] in ("user", "model") for c in contents)


async def test_gemini_dipakai(monkeypatch):
    async def ret(messages):
        return "jawaban gemini"

    async def jangan(messages):
        raise AssertionError("groq tidak boleh dipanggil")

    monkeypatch.setattr(config, "LLM_PROVIDER", "gemini")
    monkeypatch.setattr(llm, "_call_gemini", ret)
    monkeypatch.setattr(llm, "_call_groq", jangan)
    assert await llm.generate("q", ["[A] x"], "tanya_menu") == "jawaban gemini"


async def test_gemini_gagal_fallback(monkeypatch):
    async def boom(messages):
        raise RuntimeError("429 RESOURCE_EXHAUSTED")

    monkeypatch.setattr(config, "LLM_PROVIDER", "gemini")
    monkeypatch.setattr(llm, "_call_gemini", boom)
    out = await llm.generate("q", ["[A] teks A"], "tanya_menu")
    assert "sedang sibuk" in out and "teks A" in out


async def test_gemini_kunci_kosong(monkeypatch):
    monkeypatch.setattr(config, "LLM_PROVIDER", "gemini")
    monkeypatch.setattr(config, "GEMINI_API_KEY", "")
    assert "sedang sibuk" in await llm.generate("q", ["[A] x"], "tanya_menu")


@pytest.mark.parametrize("intent,kata", [
    ("tanya_event", "Lihat jadwal event"),
    ("tanya_menu", "Lihat menu"),
    ("tanya_harga", "Lihat menu"),
    ("tanya_menu_favorit", "Lihat menu"),
])
def test_penutup_sesuai_tombol(intent, kata):
    m = llm.build_messages("q", ["[A] x"], intent)
    assert "PETUNJUK PENUTUP" in m[-1]["content"] and kata in m[-1]["content"]


def test_penutup_tanpa_tombol_untuk_intent_lain():
    m = llm.build_messages("q", ["[A] x"], "di_luar_konteks")
    c = m[-1]["content"]
    assert "PETUNJUK PENUTUP" in c and "Lihat menu" not in c and "jangan menyebut tombol" in c


def test_larangan_basa_basi_dan_contoh_konsisten():
    assert "Selamat menikmati" in llm.SYSTEM_PROMPT  # disebut sebagai larangan
    for x in llm.FEW_SHOT:
        if x["role"] == "assistant":
            low = x["content"].lower()
            assert "selamat menikmati" not in low and "yuk mampir" not in low
            assert "halaman" in low


def test_fallback_pakai_penutup_tombol():
    out = llm.fallback_from_context(["[A] teks A"], "tanya_event")
    assert out.rstrip().endswith('tombol "Lihat jadwal event" di bawah.')
    out = llm.fallback_from_context(["[A] teks A"], "di_luar_konteks")
    assert "tombol" not in out
