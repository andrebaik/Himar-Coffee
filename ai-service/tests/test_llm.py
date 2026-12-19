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
    monkeypatch.setattr(config, "GROQ_API_KEYS", "")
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


class _Limit(Exception):
    status_code = 429


def _pasang_kunci(monkeypatch, kunci, perilaku):
    """perilaku: dict kunci -> 'ok' | 'limit' | 'error'. Mengembalikan list kunci yang dicoba."""
    dicoba = []

    def fake_sync(messages, api_key):
        dicoba.append(api_key)
        aksi = perilaku[api_key]
        if aksi == "limit":
            raise _Limit("429")
        if aksi == "error":
            raise RuntimeError("500")
        return f"jawaban dari {api_key}"

    monkeypatch.setattr(config, "GROQ_API_KEYS", ",".join(kunci))
    monkeypatch.setattr(config, "GROQ_API_KEY", "")
    monkeypatch.setattr(llm, "_call_groq_sync", fake_sync)
    monkeypatch.setattr(llm, "_kunci_aktif", 0)
    return dicoba


def test_daftar_kunci(monkeypatch):
    monkeypatch.setattr(config, "GROQ_API_KEYS", " gsk_k1, gsk_k2 ,,gsk_k3 ")
    monkeypatch.setattr(config, "GROQ_API_KEY", "gsk_k1")
    assert llm.groq_keys() == ["gsk_k1", "gsk_k2", "gsk_k3"]
    monkeypatch.setattr(config, "GROQ_API_KEYS", "")
    assert llm.groq_keys() == ["gsk_k1"]


async def test_pindah_kunci_saat_429_dan_ingat_yang_berhasil(monkeypatch):
    dicoba = _pasang_kunci(monkeypatch, ["gsk_k1", "gsk_k2", "gsk_k3"], {"gsk_k1": "limit", "gsk_k2": "ok", "gsk_k3": "ok"})
    assert await llm._call_groq([]) == "jawaban dari gsk_k2"
    assert dicoba == ["gsk_k1", "gsk_k2"]
    dicoba.clear()
    assert await llm._call_groq([]) == "jawaban dari gsk_k2"  # mulai dari kunci yang terakhir berhasil
    assert dicoba == ["gsk_k2"]


async def test_semua_kunci_limit_raise(monkeypatch):
    dicoba = _pasang_kunci(monkeypatch, ["gsk_k1", "gsk_k2"], {"gsk_k1": "limit", "gsk_k2": "limit"})
    with pytest.raises(_Limit):
        await llm._call_groq([])
    assert dicoba == ["gsk_k1", "gsk_k2"]


async def test_error_bukan_429_tidak_pindah_kunci(monkeypatch):
    dicoba = _pasang_kunci(monkeypatch, ["gsk_k1", "gsk_k2"], {"gsk_k1": "error", "gsk_k2": "ok"})
    with pytest.raises(RuntimeError):
        await llm._call_groq([])
    assert dicoba == ["gsk_k1"]


def test_daftar_kunci_toleran_format(monkeypatch):
    # beberapa kunci di GROQ_API_KEY, dipisah koma+spasi, plus potongan rusak yang diabaikan
    monkeypatch.setattr(config, "GROQ_API_KEYS", "")
    monkeypatch.setattr(config, "GROQ_API_KEY", "gsk_a1, gsk_b2,k_rusak  gsk_c3,gsk_a1")
    assert llm.groq_keys() == ["gsk_a1", "gsk_b2", "gsk_c3"]


# ---------- cadangan antar-penyedia (seperti versi tim DS: Groq utama, Gemini cadangan) ----------

async def test_groq_gagal_pakai_gemini_cadangan(monkeypatch):
    async def boom(messages):
        raise RuntimeError("429 semua kunci kena batas")

    async def gemini(messages):
        return "jawaban gemini"

    monkeypatch.setattr(config, "LLM_PROVIDER", "groq")
    monkeypatch.setattr(config, "GEMINI_API_KEY", "g-key")
    monkeypatch.setattr(llm, "_call_groq", boom)
    monkeypatch.setattr(llm, "_call_gemini", gemini)
    assert await llm.generate("q", ["[A] x"], "tanya_menu") == "jawaban gemini"


async def test_gemini_gagal_pakai_groq_cadangan(monkeypatch):
    async def boom(messages):
        raise RuntimeError("503")

    async def groq(messages):
        return "jawaban groq"

    monkeypatch.setattr(config, "LLM_PROVIDER", "gemini")
    monkeypatch.setattr(config, "GEMINI_API_KEY", "g-key")
    monkeypatch.setattr(config, "GROQ_API_KEY", "gsk_x")
    monkeypatch.setattr(llm, "_call_gemini", boom)
    monkeypatch.setattr(llm, "_call_groq", groq)
    assert await llm.generate("q", ["[A] x"], "tanya_menu") == "jawaban groq"


async def test_cadangan_tanpa_kunci_tidak_dipanggil(monkeypatch):
    async def boom(messages):
        raise RuntimeError("429")

    async def jangan(messages):
        raise AssertionError("gemini tanpa kunci tidak boleh dipanggil")

    monkeypatch.setattr(config, "LLM_PROVIDER", "groq")
    monkeypatch.setattr(llm, "_call_groq", boom)
    monkeypatch.setattr(llm, "_call_gemini", jangan)
    out = await llm.generate("q", ["[A] teks A"], "tanya_menu")
    assert "sedang sibuk" in out


async def test_cadangan_tetap_dalam_batas_waktu(monkeypatch):
    import time

    async def lambat(messages):
        await asyncio.sleep(1)
        return "telat"

    monkeypatch.setattr(config, "LLM_TIMEOUT_S", 0.2)
    monkeypatch.setattr(config, "LLM_PROVIDER", "groq")
    monkeypatch.setattr(config, "GEMINI_API_KEY", "g-key")
    monkeypatch.setattr(llm, "_call_groq", lambat)
    monkeypatch.setattr(llm, "_call_gemini", lambat)
    mulai = time.monotonic()
    out = await llm.generate("q", ["[A] teks A"], "tanya_menu")
    assert "sedang sibuk" in out and time.monotonic() - mulai < 0.5
