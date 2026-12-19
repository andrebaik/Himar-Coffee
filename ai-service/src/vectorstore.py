"""Index ChromaDB (cosine) untuk dokumen pengetahuan Himar."""
import hashlib
import json
import os
import re
import threading
from difflib import SequenceMatcher
from typing import Callable, Dict, List, Optional

from . import config

COLLECTION_NAME = "himar_knowledge"
MODEL_NAME = "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2"


def _default_embed() -> Callable[[List[str]], List[List[float]]]:
    from sentence_transformers import SentenceTransformer  # lazy: berat

    model = SentenceTransformer(MODEL_NAME)
    return lambda texts: model.encode(list(texts), normalize_embeddings=True).tolist()



def _lipat_huruf(s: str) -> str:
    """Huruf ganda berurutan dilipat jadi satu ("capuccino" -> "capucino")."""
    return re.sub(r"(.)\1+", r"\1", s)


def mirip_nama(nama: str, query: str, batas: float = 0.85) -> bool:
    """True bila potongan kata di `query` sangat mirip `nama` (toleran salah ketik dan spasi).
    Diambil dari versi tim DS (retrieval.py)."""
    kata = re.findall(r"\w+", query.lower())
    n = len(nama.split())
    nama_rapat = _lipat_huruf(nama.lower().replace(" ", ""))
    for ukuran in range(1, n + 2):
        for i in range(len(kata) - ukuran + 1):
            potongan = _lipat_huruf("".join(kata[i:i + ukuran]))
            if SequenceMatcher(None, nama_rapat, potongan).ratio() >= batas:
                return True
    return False

class KnowledgeIndex:
    """Index vektor dokumen pengetahuan.

    path: direktori index; chroma disimpan di <path>/chroma_db, hash konten di <path>/knowledge.hash.
    embed: callable `embed(list[str]) -> list[list[float]]` (satu vektor per teks).
           Default None = SentenceTransformer multilingual MiniLM, dimuat lazy saat pertama dipakai.
    """

    def __init__(self, path: str, embed: Optional[Callable[[List[str]], List[List[float]]]] = None):
        self.path = path
        self._embed = embed
        self._client = None
        self._lock = threading.RLock()
        self._embed_lock = threading.Lock()
        self._docs: List[Dict[str, str]] = []
        self.hash_file = os.path.join(path, "knowledge.hash")
        os.makedirs(path, exist_ok=True)

    def _embedder(self):
        with self._embed_lock:
            if self._embed is None:
                self._embed = _default_embed()
            return self._embed

    def warm(self) -> None:
        """Muat model embedding sekarang (hindari beban pada chat pertama)."""
        self._embedder()

    def has_docs(self) -> bool:
        """True bila ada dokumen di index; memuat dokumen dari Chroma bila memori kosong (setelah restart)."""
        with self._lock:
            if self._docs:
                return True
            try:
                data = self._collection().get()
            except Exception:
                return False
            for id_, doc, meta in zip(data["ids"], data["documents"], data["metadatas"]):
                prefix = "[" + meta["judul"] + "] "
                teks = doc[len(prefix):] if doc.startswith(prefix) else doc
                self._docs.append({"id": id_, "jenis": meta["jenis"], "judul": meta["judul"], "teks": teks})
            return bool(self._docs)

    def _chroma(self):
        if self._client is None:
            import chromadb

            self._client = chromadb.PersistentClient(path=os.path.join(self.path, "chroma_db"))
        return self._client

    def _collection(self):
        return self._chroma().get_or_create_collection(
            name=COLLECTION_NAME, metadata={"hnsw:space": "cosine"})

    @staticmethod
    def _hash(docs) -> str:
        return hashlib.md5(json.dumps(docs, sort_keys=True, ensure_ascii=False).encode()).hexdigest()

    def rebuild(self, docs: List[Dict[str, str]]) -> int:
        with self._lock:
            return self._rebuild(docs)

    def _rebuild(self, docs: List[Dict[str, str]]) -> int:
        """Indeks ulang bila konten berubah. Mengembalikan jumlah dokumen diindeks; 0 bila hash sama."""
        self._docs = list(docs)
        h = self._hash(docs)
        lama = ""
        if os.path.exists(self.hash_file):
            with open(self.hash_file, encoding="utf-8") as f:
                lama = f.read().strip()
        if h == lama and self._collection().count() == len(docs):
            return 0
        try:
            self._chroma().delete_collection(COLLECTION_NAME)
        except Exception:
            pass
        col = self._collection()
        if docs:
            teks = ["[" + d["judul"] + "] " + d["teks"] for d in docs]
            col.add(
                ids=[d["id"] for d in docs],
                documents=teks,
                embeddings=self._embedder()(teks),
                metadatas=[{"judul": d["judul"], "jenis": d["jenis"]} for d in docs],
            )
        with open(self.hash_file, "w", encoding="utf-8") as f:
            f.write(h)
        return len(docs)

    def search(self, query: str, k: int = 3) -> List[Dict]:
        col = self._collection()
        n = min(k, col.count())
        if n == 0:
            return []
        hasil = col.query(query_embeddings=self._embedder()([query]), n_results=n)
        return [
            {"teks": t, "judul": m["judul"], "jarak": j}
            for t, m, j in zip(hasil["documents"][0], hasil["metadatas"][0], hasil["distances"][0])
        ]

    def cari_nama(self, query: str) -> List[str]:
        """Produk/event yang namanya (>=5 huruf) disebut, termasuk salah ketik ringan untuk nama
        >=6 huruf ("capucino", "americanoo"); yang terpanjang dulu, maks 2."""
        q = query.lower()
        cocok = []
        for d in self._docs:
            nama = d["judul"].lower()
            if d["jenis"] not in ("produk", "event") or len(nama) < 5:
                continue
            if nama in q or (len(nama) >= 6 and mirip_nama(nama, q)):
                cocok.append(d)
        cocok.sort(key=lambda d: len(d["judul"]), reverse=True)
        return ["[" + d["judul"] + "] " + d["teks"] for d in cocok[:2]]

    def docs_by_jenis(self, jenis: str) -> List[str]:
        """Dokumen berjenis `jenis` dari rebuild terakhir, format "[judul] teks"."""
        with self._lock:
            return self._docs_by_jenis(jenis)

    def _docs_by_jenis(self, jenis: str) -> List[str]:
        return ["[" + d["judul"] + "] " + d["teks"] for d in self._docs if d["jenis"] == jenis]

    def retrieve(self, query: str, k: int = 3) -> List[str]:
        with self._lock:
            return self._retrieve(query, k)

    def _retrieve(self, query: str, k: int = 3) -> List[str]:
        hasil = self.cari_nama(query)
        for h in self.search(query, k):
            teks = h["teks"]
            if h["jarak"] <= config.BATAS_JARAK and teks not in hasil:
                hasil.append(teks)
        return hasil[:k]


_index: Optional[KnowledgeIndex] = None


def get_index() -> KnowledgeIndex:
    global _index
    if _index is None:
        base = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        _index = KnowledgeIndex(os.path.join(base, "vectorstore"))
    return _index
