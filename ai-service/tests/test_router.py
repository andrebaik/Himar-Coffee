import pytest

from src.router import route

pytestmark = pytest.mark.anyio


class _Fake:
    def __init__(self, d):
        self.d = d

    def predict(self, text):
        return dict(self.d)


def fake(intent, conf, raw=None, fb=None):
    raw = raw or intent
    if fb is None:
        fb = intent == "fallback"
    return _Fake({"intent": intent, "raw_intent": raw, "confidence": conf,
                  "is_fallback": fb, "clean_text": "x"})


class Spy:
    def __init__(self, value=None):
        self.value = value
        self.calls = 0

    async def __call__(self, message, intent):
        self.calls += 1
        return self.value


async def test_jam():
    r = await route("buka jam berapa", predictor=fake("tanya_jam_buka", .9))
    assert r["routing"] == "faq" and "22.00" in r["reply"]


async def test_lokasi():
    r = await route("alamat di mana", predictor=fake("tanya_lokasi", .9))
    assert r["routing"] == "faq" and "Ahmad Yani" in r["reply"]


async def test_delivery():
    r = await route("bisa delivery?", predictor=fake("tanya_pemesanan", .9))
    assert "8.000" in r["reply"] and "30.000" in r["reply"]


async def test_pembayaran():
    r = await route("bisa bayar qris?", predictor=fake("tanya_pemesanan", .9))
    assert "Midtrans" in r["reply"] and "QRIS" in r["reply"]


async def test_cara_pesan():
    r = await route("cara pesan gimana", predictor=fake("tanya_pemesanan", .9))
    assert "Checkout" in r["reply"] and "WhatsApp" in r["reply"]


async def test_keluhan():
    r = await route("kopinya basi", predictor=fake("keluhan", .95))
    assert r["intent"] == "keluhan" and r["routing"] == "keluhan"


async def test_tiket_faq_dan_event_rag():
    spy = Spy("Ada live music")
    r = await route("harga tiket event", predictor=fake("tanya_event", .9), rag=spy)
    assert r["routing"] == "faq" and spy.calls == 0
    r = await route("ada event apa", predictor=fake("tanya_event", .9), rag=spy)
    assert r["routing"] == "rag" and spy.calls == 1


async def test_tolak_tanpa_rag():
    rag = Spy()
    r = await route("siapa presiden", predictor=fake("fallback", .9, raw="fallback"), rag=rag)
    assert r["intent"] == "di_luar_konteks" and r["routing"] == "tolak" and rag.calls == 0


async def test_menu_ke_rag():
    r = await route("menu kopi apa aja", predictor=fake("tanya_menu", .9), rag=Spy("Ada Americano kak"))
    assert r["routing"] == "rag" and r["reply"] == "Ada Americano kak" and r["intent"] == "tanya_menu"


async def test_rag_kosong_tolak():
    r = await route("cara bikin website", predictor=fake("fallback", .3, raw="tanya_menu", fb=True), rag=Spy(None))
    assert r["routing"] == "tolak" and r["intent"] == "di_luar_konteks"


async def test_rag_tidak_ada_tolak():
    r = await route("menu apa", predictor=fake("tanya_menu", .9))
    assert r["routing"] == "tolak"


async def test_emoji_real():
    r = await route("🙂🙂")
    assert r["intent"] == "di_luar_konteks" and r["reply"]


async def test_sapaan_pendek():
    r = await route("malam min")
    assert r["intent"] == "sapaan" and "malam" in r["reply"].lower()


async def test_rag_sukses_tidak_pernah_fallback():
    r = await route("apa itu", predictor=fake("fallback", .3, raw="fallback", fb=True), rag=Spy("ctx"))
    assert r["intent"] == "di_luar_konteks" and r["routing"] == "rag"


async def test_semalam_bukan_sapaan():
    r = await route("skor bola semalam", predictor=fake("fallback", .9, fb=True), rag=Spy(None))
    assert r["intent"] != "sapaan" and r["routing"] == "tolak"


@pytest.mark.parametrize("teks", [
    "ada event malam ini?", "malam ini ada nobar?", "pagi, ada promo?",
    "sore ada live music?", "kopi enak pagi ini"])
async def test_pertanyaan_pendek_bukan_sapaan(teks):
    r = await route(teks, predictor=fake("tanya_event", .9), rag=Spy("ctx"))
    assert r["intent"] != "sapaan"


@pytest.mark.parametrize("teks", ["malam min", "selamat pagi kak", "halo", "assalamualaikum"])
async def test_sapaan_murni(teks):
    r = await route(teks, predictor=fake("fallback", .1, fb=True))
    assert r["intent"] == "sapaan" and r["routing"] == "balasan_tetap"


async def test_bayar_online_ke_pembayaran():
    r = await route("bisa bayar online?", predictor=fake("tanya_pemesanan", .9))
    assert "Midtrans" in r["reply"]


async def test_pesan_online_ke_cara_pesan():
    r = await route("pesan online gimana caranya", predictor=fake("tanya_pemesanan", .9))
    assert "Checkout" in r["reply"] and "30.000" not in r["reply"]


async def test_delivery_ke_rumah():
    r = await route("bisa delivery ke rumah?", predictor=fake("tanya_pemesanan", .9))
    assert "30.000" in r["reply"]


async def test_antara_bukan_delivery():
    r = await route("bedanya antara qris dan cash apa", predictor=fake("tanya_pemesanan", .9))
    assert "Midtrans" in r["reply"]


@pytest.mark.parametrize("raw,out", [
    ("keluhan", "di_luar_konteks"), ("tanya_pemesanan", "di_luar_konteks"),
    ("tanya_menu", "tanya_menu"), ("tanya_event", "tanya_event")])
async def test_label_confidence_rendah(raw, out):
    r = await route("apa itu", predictor=fake("fallback", .3, raw=raw, fb=True), rag=Spy("ctx"))
    assert r["intent"] == out and r["routing"] == "rag"


class SpyIntent(Spy):
    async def __call__(self, message, intent):
        self.intent = intent
        return await super().__call__(message, intent)


async def test_rag_menerima_intent_yang_sama_dengan_keluaran():
    # confidence rendah: intent keluaran (yang menentukan tombol backend) = raw bila eligible,
    # jadi RAG/LLM harus menerima intent yang sama agar kalimat penutup cocok dengan tombol.
    spy = SpyIntent("jawaban")
    r = await route("kopi susu yang manis", predictor=fake("fallback", .35, raw="tanya_menu"), rag=spy)
    assert r["intent"] == "tanya_menu" and spy.intent == "tanya_menu"
    spy = SpyIntent("jawaban")
    r = await route("sesuatu", predictor=fake("fallback", .35, raw="keluhan"), rag=spy)
    assert r["intent"] == "di_luar_konteks" and spy.intent == "di_luar_konteks"


# ---------- aturan yang dibawa dari versi tim DS (chatbot.py, 13 Des) ----------

async def test_promo_ke_faq():
    r = await route("lagi ada promo gak", predictor=fake("tanya_promo", .9))
    assert r["intent"] == "tanya_promo" and r["routing"] == "faq" and "promo" in r["reply"].lower()


async def test_menu_yang_menyebut_qris_ke_pembayaran():
    rag = Spy("tidak boleh dipanggil")
    r = await route("harga kopi bisa dibayar qris?", predictor=fake("tanya_harga", .8), rag=rag)
    assert r["intent"] == "tanya_pemesanan" and "Midtrans" in r["reply"] and rag.calls == 0


async def test_kata_keluhan_jelas_jadi_keluhan():
    r = await route("toiletnya kotor banget", predictor=fake("tanya_menu", .7), rag=Spy("ctx"))
    assert r["intent"] == "keluhan" and r["routing"] == "keluhan"


async def test_pertanyaan_ya_tidak_bukan_keluhan():
    r = await route("ada colokan nggak?", predictor=fake("keluhan", .8), rag=Spy(None))
    assert r["intent"] != "keluhan"


async def test_keluhan_kuat_tetap_keluhan_walau_bertanya():
    r = await route("kok kopinya pahit banget, gak bisa diganti?", predictor=fake("keluhan", .8))
    assert r["intent"] == "keluhan"


async def test_nama_menu_mengalahkan_model_ragu():
    spy = SpyIntent("Americano Rp18.000 kak")
    r = await route("amerikano brp", predictor=fake("fallback", .9, raw="fallback"), rag=spy,
                    nama_menu=lambda m: True)
    assert r["intent"] == "tanya_menu" and r["routing"] == "rag" and spy.intent == "tanya_menu"


async def test_pesan_pendek_tak_dikenal_minta_perjelas():
    r = await route("yang itu", predictor=fake("fallback", .3, raw="tanya_menu", fb=True), rag=Spy(None),
                    nama_menu=lambda m: False)
    assert r["routing"] == "minta_perjelas" and "lebih lengkap" in r["reply"]


async def test_pesan_pendek_yang_yakin_di_luar_konteks_tetap_ditolak():
    r = await route("presiden siapa", predictor=fake("fallback", .9, raw="fallback"), rag=Spy(None),
                    nama_menu=lambda m: False)
    assert r["routing"] == "tolak"


async def test_bayar_saat_model_ragu_tetap_faq_pembayaran():
    rag = Spy("tidak boleh dipanggil")
    r = await route("harga kopi kalau bayar qris", predictor=fake("fallback", .4, raw="tanya_harga", fb=True), rag=rag)
    assert r["intent"] == "tanya_pemesanan" and r["routing"] == "faq" and "Midtrans" in r["reply"] and rag.calls == 0
