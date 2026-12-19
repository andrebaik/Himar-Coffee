import re
import string

#  slang chat sehari-hari
SLANG_DICTIONARY = {
    "gmn": "bagaimana",
    "gimana": "bagaimana",
    "bgmn": "bagaimana",
    "dmn": "dimana",
    "dmana": "dimana",
    "dimanakah": "dimana",
    "brp": "berapa",
    "brapa": "berapa",
    "psn": "pesan",
    "pesen": "pesan",
    "mesen": "pesan",
    "order": "pesan",
    "boking": "booking",
    "reserv": "reservasi",
    "bgt": "banget",
    "bgtu": "begitu",
    "ga": "tidak",
    "gak": "tidak",
    "ngga": "tidak",
    "nggak": "tidak",
    "tdk": "tidak",
    "gk": "tidak",
    "bs": "bisa",
    "bsa": "bisa",
    "dpt": "dapat",
    "km": "kamu",
    "sy": "saya",
    "gw": "saya",
    "gue": "saya",
    "aku": "saya",
    "ka": "kak",
    "kakak": "kak",
    "min": "admin",
    "mimin": "admin",
    "dftr": "daftar",
    "hrg": "harga",
    "hrgnya": "harganya",
    "klo": "kalau",
    "kl": "kalau",
    "kalo": "kalau",
    "makasih": "terima kasih",
    "thanks": "terima kasih",
    "thx": "terima kasih",
    "tengkyu": "terima kasih",
    "nuhun": "terima kasih",
    "hatur nuhun": "terima kasih",
    "rekomended": "rekomendasi",
    "fav": "favorit",
    "bestseller": "best seller"
}

def clean_text(text: str) -> str:
    
    if not isinstance(text, str):
        return ""

    # 1. Lowercase
    text = text.lower().strip()

    # 2. Hapus tanda baca
    text = re.sub(f"[{re.escape(string.punctuation)}]", " ", text)

    # 2b. Hapus emoji/simbol non-alfanumerik lain
    text = re.sub(r"[^\w\s]", " ", text)

    # 3. Rapikan spasi berlebih
    text = re.sub(r"\s+", " ", text).strip()

    # 4. Normalisasi kata menggunakan kamus slang
    words = text.split()
    normalized_words = [SLANG_DICTIONARY.get(w, w) for w in words]
    clean_result = " ".join(normalized_words)

    return clean_result

if __name__ == "__main__":
    # uji mandiri 
    sample_text = "Halo min, gmn cara psn kopi? brp hrg signaturenya bgt?"
    print("Teks Asli   :", sample_text)
    print("Hasil Bersih:", clean_text(sample_text))