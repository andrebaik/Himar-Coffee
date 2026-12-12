"""Router intent: balasan tetap, FAQ, keluhan, RAG, atau tolak."""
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


async def route(message: str, *, predictor=None, rag=None) -> dict:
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
    return tolak()
