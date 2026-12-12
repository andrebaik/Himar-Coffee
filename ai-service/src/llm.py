import asyncio
import logging
import re

from . import config

logger = logging.getLogger("llm")

SYSTEM_PROMPT = """Kamu adalah barista Himar Coffee Garut, kedai kopi yang hangat dan bersahaja. Jawab dalam Bahasa Indonesia yang ramah dan sapa pelanggan dengan "kak".

Aturan:
- Jawab HANYA berdasarkan bagian KONTEKS yang diberikan. Jangan mengarang menu, harga, jadwal, atau angka.
- Jika KONTEKS tidak memuat jawabannya, katakan dengan sopan bahwa kamu belum punya informasinya dan sarankan kakak menghubungi kedai.
- Jika pertanyaan tidak berkaitan dengan Himar Coffee (misalnya politik, coding, matematika, cuaca), tolak dengan sopan dan tawarkan bantuan seputar menu, event, atau pemesanan Himar.
- Jawab ringkas, maksimal 4 kalimat, tanpa markdown berlebihan."""

FEW_SHOT = [
    {
        "role": "user",
        "content": "KONTEKS:\n[Americano] Kopi hitam klasik. Harga Rp16.000. Varian Hot dan Cold.\n\nPertanyaan: berapa harga americano?",
    },
    {
        "role": "assistant",
        "content": "Americano di Himar harganya Rp16.000 ya kak, tersedia varian Hot dan Cold.",
    },
    {
        "role": "user",
        "content": "KONTEKS:\n[Menu terlaris] 1. Butterscotch Latte (terjual 120 cup)\n2. Americano (terjual 95 cup)\n\nPertanyaan: kopi apa yang paling favorit?",
    },
    {
        "role": "assistant",
        "content": "Yang paling favorit saat ini Butterscotch Latte kak, sudah terjual 120 cup. Kalau mau yang lebih klasik, Americano juga banyak dipesan.",
    },
    {
        "role": "user",
        "content": "KONTEKS:\n[Event Nobar] Nobar bareng komunitas, Sabtu 20.00 WIB di Himar Coffee.\n\nPertanyaan: ada event apa minggu ini?",
    },
    {
        "role": "assistant",
        "content": "Ada Nobar bareng komunitas kak, hari Sabtu jam 20.00 WIB di Himar Coffee. Yuk mampir!",
    },
]


def build_messages(question: str, context: list[str], intent: str) -> list[dict]:
    ctx = "\n".join(context) if context else "(tidak ada konteks)"
    return [
        {"role": "system", "content": SYSTEM_PROMPT},
        *FEW_SHOT,
        {"role": "user", "content": f"KONTEKS:\n{ctx}\n\nPertanyaan: {question}"},
    ]


def fallback_from_context(context: list[str]) -> str:
    teks = [re.sub(r"^\[[^\]]*\]\s*", "", c).strip() for c in context[:2]]
    return "Maaf kak, asisten AI sedang sibuk, jadi ini info yang kutemukan:\n" + "\n".join(teks)


def _call_groq_sync(messages: list[dict]) -> str:
    from groq import Groq

    client = Groq(api_key=config.GROQ_API_KEY, timeout=config.LLM_TIMEOUT_S, max_retries=0)
    res = client.chat.completions.create(
        model=config.GROQ_MODEL,
        messages=messages,
        temperature=0.3,
        max_tokens=500,
    )
    return res.choices[0].message.content or ""


def provider() -> str:
    """Penyedia LLM aktif: LLM_PROVIDER bila diisi, selain itu Gemini bila kuncinya ada."""
    if config.LLM_PROVIDER in ("gemini", "groq"):
        return config.LLM_PROVIDER
    return "gemini" if config.GEMINI_API_KEY else "groq"


def to_gemini(messages: list[dict]) -> tuple[str, list[dict]]:
    """Ubah pesan format chat (system/user/assistant) ke system_instruction + contents Gemini."""
    system = "\n\n".join(m["content"] for m in messages if m["role"] == "system")
    contents = [
        {"role": "model" if m["role"] == "assistant" else "user", "parts": [{"text": m["content"]}]}
        for m in messages
        if m["role"] != "system"
    ]
    return system, contents


async def _call_gemini(messages: list[dict]) -> str:
    if not config.GEMINI_API_KEY:
        raise RuntimeError("GEMINI_API_KEY kosong")
    from google import genai
    from google.genai import types

    system, contents = to_gemini(messages)
    client = genai.Client(
        api_key=config.GEMINI_API_KEY,
        http_options=types.HttpOptions(timeout=int(config.LLM_TIMEOUT_S * 1000)),
    )
    res = await client.aio.models.generate_content(
        model=config.GEMINI_MODEL,
        contents=contents,
        config=types.GenerateContentConfig(
            system_instruction=system,
            temperature=0.3,
            max_output_tokens=800,
        ),
    )
    return res.text or ""


async def _call_groq(messages: list[dict]) -> str:
    if not config.GROQ_API_KEY:
        raise RuntimeError("GROQ_API_KEY kosong")
    return await asyncio.to_thread(_call_groq_sync, messages)


async def generate(question: str, context: list[str], intent: str) -> str:
    messages = build_messages(question, context, intent)
    try:
        call = _call_gemini if provider() == "gemini" else _call_groq
        out = await asyncio.wait_for(call(messages), timeout=config.LLM_TIMEOUT_S)
        if out and out.strip():
            return out.strip()
        logger.warning("LLM mengembalikan jawaban kosong, memakai fallback")
    except Exception as e:
        logger.warning("Panggilan LLM gagal (%s): %s", type(e).__name__, e)
    return fallback_from_context(context)
