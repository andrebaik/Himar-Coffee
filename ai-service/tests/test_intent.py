import pytest

from src.intent import get_predictor
from src.preprocessing import clean_text


def test_slang():
    assert clean_text("Halo min, gmn cara psn kopi? brp hrgnya") == "halo admin bagaimana cara pesan kopi berapa harganya"


def test_kosong():
    assert clean_text("") == "" and clean_text(None) == ""


@pytest.mark.parametrize("teks,exp", [
    ("Halo selamat siang min", "sapaan"),
    ("ada menu apa aja kak?", "tanya_menu"),
    ("alamat himar coffee di mana", "tanya_lokasi"),
    ("pelayanannya lambat banget nih mengecewakan", "keluhan"),
    ("terima kasih ya kak", "pamitan"),
])
def test_intent(teks, exp):
    assert get_predictor().predict(teks)["intent"] == exp


def test_emoji_only():
    r = get_predictor().predict("🙂🙂 !!!")
    assert r["intent"] == "fallback" and r["is_fallback"] and r["confidence"] == 0.0
