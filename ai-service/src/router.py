"""Router intent: balasan tetap, FAQ, keluhan, RAG, atau tolak."""
import json
import random
from pathlib import Path

from .intent import get_predictor

DATA = Path(__file__).resolve().parent.parent / "data" / "faq.json"
_faq: dict | None = None

SAPAAN_DASAR = ["halo", "hai", "pagi", "siang", "sore", "malam", "assalam", "sampurasun", "permisi"]
KATA_LAYANAN = ["buka", "tutup", "jam", "harga", "menu", "lokasi", "alamat", "pesan", "order"]
KATA_DELIVERY = ["ojek", "ojol", "antar", "delivery", "online", "ongkir"]
KATA_BAYAR = ["qris", "bayar", "pembayaran", "transfer", "tunai"]
INTENT_RAG = {"tanya_menu", "tanya_menu_favorit", "tanya_harga"}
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


def _sapaan(text: str) -> str:
    cfg = _data()["balasan_tetap"]["sapaan"]
    if any(s in text for s in ["assalam", "asalam", "samlikum"]):
        return cfg["salam"]
    for waktu in ["pagi", "siang", "sore", "malam"]:
        if waktu in text:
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
    if (len(text.split()) <= 4 and any(s in text for s in SAPAAN_DASAR)
            and not any(k in text for k in KATA_LAYANAN)):
        return _result("sapaan", conf, _sapaan(text), "balasan_tetap")

    if not pred.get("clean_text", "x"):
        return tolak()
    if raw == "fallback" and (not is_fb or conf >= 0.5):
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
            if any(k in text for k in KATA_DELIVERY):
                fid = "cara-datang-dan-antar"
            elif any(k in text for k in KATA_BAYAR):
                fid = "pembayaran"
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
        ctx = await rag(message, intent) if rag else None
        if ctx:
            out = raw if is_fb and raw != "fallback" else (OOC if intent == "fallback" else intent)
            return _result(out, conf, ctx, "rag")
    return tolak()
