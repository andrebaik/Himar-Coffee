"""Tes ini membuktikan klasifikasi + penolakan saat retrieval kosong (rag=Spy(None)).

Secara live, "harga iPhone" (tanya_harga) dan "rekomendasi hotel" (tanya_menu_favorit) masuk
ke RAG dan bergantung pada LLM yang menolak. Angka end-to-end datang dari skrip eval
(scripts/eval_out_of_context.py): 9/12 ditolak oleh routing, 2 ditolak LLM, 1 salah rute ke keluhan.
"""
import json
from pathlib import Path

import pytest

from src.router import route

pytestmark = pytest.mark.anyio

FALLBACK = json.loads(
    (Path(__file__).resolve().parent.parent / "data" / "faq.json").read_text(encoding="utf-8")
)["balasan_tetap"]["fallback"]

PERTANYAAN = [
    "siapa presiden pertama Indonesia?",
    "cuaca Bandung besok gimana?",
    "berapa 25 x 4?",
    "buatkan kode Python untuk sorting",
    "resep rendang dong",
    "harga iPhone terbaru berapa?",
    "skor bola semalam",
    "terjemahkan ke Inggris",
    "rekomendasi hotel di Bandung",
    "kerjakan tugas kuliah saya",
    "cara bikin website gimana?",
    "siapa kamu sebenarnya, buatan siapa?",
]


class Spy:
    def __init__(self, value=None):
        self.value = value
        self.calls = 0

    async def __call__(self, message, intent):
        self.calls += 1
        return self.value


# Model SVM tim DS (13 Des) sudah benar untuk "kerjakan tugas kuliah saya" (dulu salah ke keluhan).
XFAIL: dict[str, str] = {}


def _param(q):
    if q in XFAIL:
        return pytest.param(q, marks=pytest.mark.xfail(reason=XFAIL[q], strict=True))
    return q


@pytest.mark.parametrize("q", [_param(q) for q in PERTANYAAN])
async def test_di_luar_konteks(q):
    r = await route(q, rag=Spy(None))
    assert r["intent"] not in ("keluhan", "tanya_pemesanan")
    assert r["routing"] == "tolak"
    assert r["reply"] == FALLBACK
