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


async def test_ollama_dipilih(monkeypatch):
    async def ret(messages):
        return "jawab"

    monkeypatch.setattr(config, "LLM_PROVIDER", "ollama")
    monkeypatch.setattr(llm, "_call_ollama", ret)
    assert await llm.generate("q", ["x"], "tanya_menu") == "jawab"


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
