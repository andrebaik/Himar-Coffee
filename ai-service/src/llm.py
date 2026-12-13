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
- Jawab ringkas, maksimal 4 kalimat, tanpa markdown berlebihan.
- Akhiri jawaban dengan satu kalimat yang memberi tahu di mana info lengkapnya, berdasarkan fakta di PETUNJUK PENUTUP, ditulis dengan kalimatmu sendiri (jangan menyalin petunjuknya). Jangan menutup dengan basa-basi seperti "Selamat menikmati", "Yuk mampir", atau "Semoga membantu"."""

FEW_SHOT = [
    {
        "role": "user",
        "content": "KONTEKS:\n[Americano] Kopi hitam klasik. Harga Rp16.000. Varian Hot dan Cold.\n\nPETUNJUK PENUTUP: {menu}\n\nPertanyaan: berapa harga americano?",
    },
    {
        "role": "assistant",
        "content": "Americano di Himar harganya Rp16.000 ya kak, tersedia varian Hot dan Cold. Foto dan pilihan variannya bisa kakak lihat di halaman Menu lewat tombol \"Lihat menu\" di bawah.",
    },
    {
        "role": "user",
        "content": "KONTEKS:\n[Menu terlaris] 1. Butterscotch Latte (terjual 120 cup)\n2. Americano (terjual 95 cup)\n\nPETUNJUK PENUTUP: {menu}\n\nPertanyaan: kopi apa yang paling favorit?",
    },
    {
        "role": "assistant",
        "content": "Yang paling favorit saat ini Butterscotch Latte kak, sudah terjual 120 cup. Kalau mau yang lebih klasik, Americano juga banyak dipesan. Keduanya bisa langsung dipesan dari halaman Menu lewat tombol \"Lihat menu\" di bawah.",
    },
    {
        "role": "user",
        "content": "KONTEKS:\n[Event Nobar] Nobar bareng komunitas, Sabtu 20.00 WIB di Himar Coffee.\n\nPETUNJUK PENUTUP: {event}\n\nPertanyaan: ada event apa minggu ini?",
    },
    {
        "role": "assistant",
        "content": "Ada Nobar bareng komunitas kak, hari Sabtu jam 20.00 WIB di Himar Coffee. Info lengkap, harga tiket, dan kuotanya ada di halaman Event lewat tombol \"Lihat jadwal event\" di bawah.",
    },
]


# Kalimat penutup per intent. Tombol yang disebut harus sama dengan tombol yang
# ditambahkan backend (backend/src/controllers/chatController.js).
PENUTUP_EVENT = 'info lengkap, harga tiket, dan kuota ada di halaman Event; di bawah jawabanmu ada tombol "Lihat jadwal event".'
PENUTUP_MENU = 'foto, varian, harga lengkap, dan pemesanan ada di halaman Menu; di bawah jawabanmu ada tombol "Lihat menu".'
PENUTUP_UMUM = ("menu lengkap ada di halaman Menu website Himar Coffee. Di bawah jawabanmu TIDAK ada tombol, "
                "jadi jangan menyebut tombol apa pun. Bila pertanyaan di luar Himar, cukup tawarkan bantuan seputar Himar.")
PENUTUP = {
    "tanya_event": PENUTUP_EVENT,
    "tanya_menu": PENUTUP_MENU,
    "tanya_harga": PENUTUP_MENU,
    "tanya_menu_favorit": PENUTUP_MENU,
}
FEW_SHOT = [
    {**m, "content": m["content"].replace("{menu}", PENUTUP_MENU).replace("{event}", PENUTUP_EVENT)}
    for m in FEW_SHOT
]


def build_messages(question: str, context: list[str], intent: str) -> list[dict]:
    ctx = "\n".join(context) if context else "(tidak ada konteks)"
    penutup = PENUTUP.get(intent, PENUTUP_UMUM)
    return [
        {"role": "system", "content": SYSTEM_PROMPT},
        *FEW_SHOT,
        {"role": "user", "content": f"KONTEKS:\n{ctx}\n\nPETUNJUK PENUTUP: {penutup}\n\nPertanyaan: {question}"},
    ]


PENUTUP_CADANGAN = {
    "tanya_event": 'Info lengkapnya ada di halaman Event lewat tombol "Lihat jadwal event" di bawah.',
    "tanya_menu": 'Detail lengkapnya ada di halaman Menu lewat tombol "Lihat menu" di bawah.',
    "tanya_harga": 'Detail lengkapnya ada di halaman Menu lewat tombol "Lihat menu" di bawah.',
    "tanya_menu_favorit": 'Detail lengkapnya ada di halaman Menu lewat tombol "Lihat menu" di bawah.',
}


def fallback_from_context(context: list[str], intent: str = "") -> str:
    teks = [re.sub(r"^\[[^\]]*\]\s*", "", c).strip() for c in context[:2]]
    out = "Maaf kak, asisten AI sedang sibuk, jadi ini info yang kutemukan:\n" + "\n".join(teks)
    return out + "\n" + PENUTUP_CADANGAN.get(intent, "Menu lengkap ada di halaman Menu website Himar Coffee.")


def _call_groq_sync(messages: list[dict], api_key: str) -> str:
    from groq import Groq

    client = Groq(api_key=api_key, timeout=config.LLM_TIMEOUT_S, max_retries=0)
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


def _pecah_kunci(teks: str) -> list[str]:
    bagian = [b for b in re.split(r"[\s,;]+", teks or "") if b]
    abaikan = [b for b in bagian if not b.startswith("gsk_")]
    if abaikan:
        logger.warning("%d potongan di variabel kunci Groq diabaikan (bukan berawalan gsk_)", len(abaikan))
    return list(dict.fromkeys(b for b in bagian if b.startswith("gsk_")))


def groq_keys() -> list[str]:
    """Kunci dari GROQ_API_KEYS, atau GROQ_API_KEY bila itu kosong. Boleh berisi beberapa
    kunci dipisah koma/spasi; hanya potongan berawalan gsk_ yang dipakai, duplikat dibuang."""
    return _pecah_kunci(config.GROQ_API_KEYS) or _pecah_kunci(config.GROQ_API_KEY)


_kunci_aktif = 0  # indeks kunci yang terakhir berhasil; percobaan berikutnya mulai dari sini


def _kena_batas(e: Exception) -> bool:
    return getattr(e, "status_code", None) == 429


async def _call_groq(messages: list[dict]) -> str:
    """Coba kunci satu per satu; pindah ke kunci berikutnya hanya bila kena batas (429)."""
    global _kunci_aktif
    keys = groq_keys()
    if not keys:
        raise RuntimeError("GROQ_API_KEY kosong")
    mulai = _kunci_aktif % len(keys)
    for i in range(len(keys)):
        n = (mulai + i) % len(keys)
        try:
            out = await asyncio.to_thread(_call_groq_sync, messages, keys[n])
        except Exception as e:
            if _kena_batas(e) and i < len(keys) - 1:
                logger.info("Kunci Groq ke-%d kena batas, mencoba kunci berikutnya", n + 1)
                continue
            raise
        _kunci_aktif = n
        return out
    raise RuntimeError("tidak ada kunci Groq yang bisa dipakai")


def urutan_penyedia() -> list[str]:
    """Penyedia utama dulu, lalu penyedia lain sebagai cadangan bila kuncinya ada
    (seperti versi tim DS: Groq gagal -> Gemini)."""
    utama = provider()
    lain = "groq" if utama == "gemini" else "gemini"
    ada_kunci = bool(groq_keys()) if lain == "groq" else bool(config.GEMINI_API_KEY)
    return [utama, lain] if ada_kunci else [utama]


async def generate(question: str, context: list[str], intent: str) -> str:
    messages = build_messages(question, context, intent)
    loop = asyncio.get_running_loop()
    batas = loop.time() + config.LLM_TIMEOUT_S  # satu anggaran waktu untuk utama + cadangan
    for nama in urutan_penyedia():
        sisa = batas - loop.time()
        if sisa <= 0:
            break
        call = _call_gemini if nama == "gemini" else _call_groq
        try:
            out = await asyncio.wait_for(call(messages), timeout=sisa)
            if out and out.strip():
                return out.strip()
            logger.warning("LLM %s mengembalikan jawaban kosong", nama)
        except Exception as e:
            logger.warning("Panggilan LLM %s gagal (%s): %s", nama, type(e).__name__, e)
    return fallback_from_context(context, intent)
