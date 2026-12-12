"""Evaluasi pipeline asli (backend + embedding + LLM): jalankan dari ai-service/ dengan
`.venv/bin/python -m scripts.eval_out_of_context`."""
import asyncio

from src import rag
from src.router import route
from tests.test_out_of_context import PERTANYAAN as DI_LUAR

DALAM = [
    "berapa harga americano?",
    "menu signature apa saja?",
    "rekomendasi kopi paling laris dong",
    "ada event apa di himar?",
    "jam buka hari minggu?",
    "alamat himar di mana?",
    "bisa delivery?",
    "bayar pakai apa saja?",
    "menu non-kopi apa saja?",
    "kopi susu yang manis apa?",
]


def _cell(s: str, n: int = 80) -> str:
    s = " ".join(str(s).split()).replace("|", "/")
    return s if len(s) <= n else s[: n - 3] + "..."


async def main() -> None:
    n = await rag.refresh_index()
    print(f"<!-- index: {n} dokumen diindeks ulang -->\n")
    for judul, daftar in (("Di luar konteks", DI_LUAR), ("Dalam konteks", DALAM)):
        print(f"### {judul}\n")
        print("| pertanyaan | intent | confidence | jalur | ringkas jawaban |")
        print("|---|---|---|---|---|")
        for q in daftar:
            r = await route(q, rag=rag.answer)
            print(f"| {_cell(q, 60)} | {r['intent']} | {r['confidence']:.2f} | {r['routing']} | {_cell(r['reply'])} |")
        print()


if __name__ == "__main__":
    asyncio.run(main())
