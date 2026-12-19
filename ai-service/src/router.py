"""Router intent: balasan tetap, FAQ, keluhan, RAG, minta diperjelas, atau tolak."""
import json
import random
import re
from pathlib import Path

from .intent import CONFIDENCE_THRESHOLD, get_predictor

DATA = Path(__file__).resolve().parent.parent / "data" / "faq.json"
_faq: dict | None = None

KATA_DELIVERY = ["ojek", "ojol", "antar", "delivery", "ongkir"]
KATA_BAYAR = ["bayar", "pembayaran", "qris", "transfer", "tunai", "cash", "debit", "kartu",
              "ewallet", "e-wallet", "gopay", "ovo", "dana", "shopeepay"]
KATA_SAPAAN_ISI = {"halo", "hai", "hi", "pagi", "siang", "sore", "malam", "selamat", "admin", "kak",
                   "min", "permisi", "sampurasun", "punten", "ya", "nih", "dong", "semua"}
# Kata yang pasti soal pembayaran: pertanyaan menu/harga yang menyebutnya dialihkan ke FAQ pembayaran.
KATA_BAYAR_PASTI = ["pembayaran", "metode bayar", "qris", "e-wallet", "ewallet", "tunai", "transfer", "debit"]
# Keluhan yang jelas; pertanyaan ya/tidak ("ada AC nggak?") tidak dihitung keluhan.
KATA_KELUHAN = ["berisik", "bising", "rusak", "kotor", "bau", "mengecewakan", "kecewa", "jelek",
                "bocor", "tidak sopan", "nggak sopan", "gak sopan", "buka tutup sendiri", "lemot"]
KATA_KELUHAN_KUAT = ["komplain", "kecewa", "refund", "parah", "jelek", "kok "]
MINTA_PERJELAS = ("Maaf kak, bisa ditulis lebih lengkap? Misalnya: 'Harga Americano berapa?' "
                  "atau 'Ada event apa minggu ini?'")
INTENT_RAG = {"tanya_menu", "tanya_menu_favorit", "tanya_harga"}
RAG_ELIGIBLE = {"tanya_menu", "tanya_menu_favorit", "tanya_harga", "tanya_event"}
OOC = "di_luar_konteks"


def _data() -> dict:
    global _faq
    if _faq is None:
        _faq = json.loads(DATA.read_text(encoding="utf-8"))
    return _faq


def _faq_answer(faq_id: str) -> str:
    for item in _data()["faq"]:
        if item["id"] == faq_id:
            return item["jawaban"]
    return ""


def _pick(v):
    return random.choice(v) if isinstance(v, list) else v


def _tokens(text: str) -> list[str]:
    return re.findall(r"\w+", text.lower())


def _sapaan(text: str) -> str:
    cfg = _data()["balasan_tetap"]["sapaan"]
    toks = _tokens(text)
    if any(t.startswith(("assalam", "asalam", "samlikum")) for t in toks):
        return cfg["salam"]
    for waktu in ["pagi", "siang", "sore", "malam"]:
        if waktu in toks:
            return cfg["berwaktu"].format(waktu=waktu)
    return _pick(cfg["umum"])


def _result(intent, conf, reply, routing):
    return {"intent": intent, "confidence": conf, "reply": reply, "routing": routing}


def _ada_nama_menu(message: str) -> bool:
    from .vectorstore import get_index  # lazy: router tetap ringan diimpor
    return bool(get_index().cari_nama(message))


def _tanya_ya_tidak(text: str) -> bool:
    return "?" in text and re.search(r"\b(ga|gak|nggak|ngga|tidak|apakah)\b", text) is not None


async def route(message: str, *, predictor=None, rag=None, nama_menu=None) -> dict:
    pred = (predictor or get_predictor()).predict(message)
    intent = pred["intent"]
    raw = pred.get("raw_intent", intent)
    conf = float(pred["confidence"])
    is_fb = pred["is_fallback"]
    text = message.lower().strip()
    tetap = _data()["balasan_tetap"]

    def tolak():
        return _result(OOC, conf, tetap["fallback"], "tolak")

    # pengaman sapaan pendek
    toks = _tokens(text)
    def _isi_sapaan(t):
        return t in KATA_SAPAAN_ISI or t.startswith(("assalam", "asalam", "samlikum"))

    if toks and len(toks) <= 4 and all(_isi_sapaan(t) for t in toks):
        return _result("sapaan", conf, _sapaan(text), "balasan_tetap")

    if not pred.get("clean_text", "x"):
        return tolak()

    # Aturan kata kunci dari tim DS (chatbot.py), dijalankan sebelum keputusan model dipakai.
    if (intent in INTENT_RAG or raw in INTENT_RAG) and any(k in text for k in KATA_BAYAR_PASTI):
        intent, raw, is_fb = "tanya_pemesanan", "tanya_pemesanan", False
    ya_tidak = _tanya_ya_tidak(text)
    if (intent not in ("keluhan", "sapaan", "pamitan") and not ya_tidak
            and any(k in text for k in KATA_KELUHAN)):
        return _result("keluhan", conf, tetap["keluhan"], "keluhan")
    if intent == "keluhan" and ya_tidak and not any(k in text for k in KATA_KELUHAN_KUAT):
        # "ada colokan nggak?" bukan keluhan: biarkan RAG menjawab atau menolak
        intent, raw, is_fb = "fallback", "fallback", True
    # Menyebut nama menu (termasuk salah ketik) = pasti soal Himar, walau model ragu.
    if (is_fb or raw == "fallback") and (nama_menu or _ada_nama_menu)(message):
        intent, raw, is_fb = "tanya_menu", "tanya_menu", False

    if raw == "fallback" and conf >= CONFIDENCE_THRESHOLD:
        return tolak()  # model yakin di luar konteks; RAG tidak dipanggil

    use_rag = is_fb or intent in INTENT_RAG
    if not is_fb:
        if intent == "sapaan":
            return _result(intent, conf, _sapaan(text), "balasan_tetap")
        if intent == "pamitan":
            return _result(intent, conf, _pick(tetap["pamitan"]), "balasan_tetap")
        if intent == "tanya_jam_buka":
            return _result(intent, conf, _faq_answer("jam-buka"), "faq")
        if intent == "tanya_lokasi":
            return _result(intent, conf, _faq_answer("lokasi"), "faq")
        if intent == "tanya_pemesanan":
            kata = set(_tokens(text)) | set(re.findall(r"[\w-]+", text))
            if kata & set(KATA_BAYAR):
                fid = "pembayaran"
            elif kata & set(KATA_DELIVERY):
                fid = "cara-datang-dan-antar"
            else:
                fid = "cara-pesan"
            return _result(intent, conf, _faq_answer(fid), "faq")
        if intent == "keluhan":
            return _result(intent, conf, tetap["keluhan"], "keluhan")
        if intent == "tanya_promo":
            return _result(intent, conf, _faq_answer("promo"), "faq")
        if intent == "tanya_event":
            if "tiket" in text:
                return _result(intent, conf, _faq_answer("tiket-event"), "faq")
            use_rag = True

    if use_rag:
        # intent keluaran menentukan tombol di backend; RAG/LLM memakai intent yang sama
        out = (raw if raw in RAG_ELIGIBLE else OOC) if is_fb else intent
        ctx = await rag(message, out) if rag else None
        if ctx:
            return _result(out, conf, ctx, "rag")
    # Pesan sangat pendek yang tidak dikenali: minta ditulis lengkap, bukan langsung ditolak.
    if len(toks) <= 2 and conf < 0.60:
        return _result(OOC, conf, MINTA_PERJELAS, "minta_perjelas")
    return tolak()
