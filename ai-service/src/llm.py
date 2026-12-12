import json
import re
import logging
from typing import Dict, Any
from .config import GROQ_API_KEY
from .catalog import ensure_catalog_loaded, get_catalog_context

logger = logging.getLogger("llm")

SYSTEM_PROMPT = """Kamu adalah asisten barista cerdas dan ramah untuk kedai kopi "Himar Coffee Garut" (kedai kopi hangat dan bersahaja di Jl. Ahmad Yani No. 202, Garut Kota, Kabupaten Garut, Jawa Barat).

Tugasmu:
1. Menjawab pertanyaan pelanggan secara spesifik, akurat, hangat, dan ringkas dalam Bahasa Indonesia sesuai maksud pertanyaan mereka (JANGAN selalu membalas daftar menu yang sama persis untuk pertanyaan berbeda).
2. Jika pelanggan bertanya kopi/menu terbaik, terlaris, favorit, atau paling banyak diorder, prioritaskan menjawab dari bagian [Menu Paling Laris / Best Seller] beserta jumlah terjualnya atau rekomendasi menu UNGGULAN SIGNATURE sesuai selera yang ditanyakan.
3. Jika pelanggan bertanya kategori spesifik (misalnya non-kopi, teh, makanan, atau harga tertentu), jawab hanya item yang relevan dengan kategori tersebut.
4. Jika pelanggan bertanya cara pesan, pembayaran, atau delivery, jelaskan alur Checkout Online Midtrans (QRIS/e-wallet/VA) dan aturan Himar Delivery (ongkir Rp8.000, min. order Rp30.000, menu Signature Coffee dihitung 2x untuk syarat minimum).
5. Mengklasifikasikan maksud (intent) pengguna secara tepat ke dalam salah satu dari 5 kategori:
   - "tanya_menu": Pertanyaan seputar menu, kopi terbaik/terlaris, minuman, makanan, harga, rekomendasi, varian.
   - "tanya_event": Pertanyaan seputar acara, jadwal event, workshop, live music, atau kegiatan komunitas.
   - "pemesanan": Niat membeli, cara pesan, checkout, pembayaran, delivery, atau lokasi/jam buka kedai.
   - "keluhan": Kritik, komplain, kekecewaan terhadap pelayanan/rasa/kecepatan.
   - "di_luar_konteks": Pertanyaan yang tidak ada kaitannya dengan Himar Coffee Garut (misal: cuaca umum, politik, matematika, coding, dll).

PENTING:
- Jawab HANYA berdasarkan konteks data katalog, best seller, event, dan cara pemesanan yang diberikan. Jangan mengarang menu atau angka yang tidak ada.
- Format keluaran WAJIB berupa JSON murni tanpa markdown pembungkus dengan struktur:
{
  "intent": "tanya_menu | tanya_event | pemesanan | keluhan | di_luar_konteks",
  "confidence": 0.95,
  "reply": "Teks jawaban ramah untuk pelanggan..."
}
"""


def fallback_keyword_classifier(message: str) -> Dict[str, Any]:
    lower = message.lower()
    if re.search(r"(pesan|order|beli|checkout|cara pesan|delivery|ongkir|bayar|qris)", lower):
        return {
            "intent": "pemesanan",
            "confidence": 0.9,
            "reply": (
                "Kamu bisa langsung pilih menu di halaman Menu, masukkan ke keranjang, lalu klik 'Lanjut ke Checkout' "
                "untuk bayar via QRIS/e-wallet/VA. Tersedia Ambil di Kedai (gratis ongkir) atau Himar Delivery "
                "(ongkir Rp8.000, min. order Rp30.000 — menu Signature dihitung 2x!)."
            ),
        }
    if re.search(r"(keluhan|kecewa|lambat|komplain|kritik|masalah)", lower):
        return {
            "intent": "keluhan",
            "confidence": 0.9,
            "reply": "Mohon maaf atas ketidaknyamanan yang kamu alami. Kami sangat menghargai setiap masukan untuk Himar Coffee. Silakan hubungi pengelola kami.",
        }
    if re.search(r"(event|acara|jadwal|komunitas|workshop|live music|akustik)", lower):
        return {
            "intent": "tanya_event",
            "confidence": 0.9,
            "reply": "Di Himar Coffee sering ada live acoustic dan temu komunitas. Silakan cek jadwal event di halaman Event kami!",
        }
    if re.search(r"(menu|harga|kopi|minum|makan|katalog|daftar|rekomendasi|terbaik|terlaris|favorit)", lower):
        return {
            "intent": "tanya_menu",
            "confidence": 0.9,
            "reply": "Menu unggulan kami adalah The Lost Sheep dan Merry Gloss. Silakan cek halaman Menu untuk melihat seluruh pilihan dan varian!",
        }
    return {
        "intent": "di_luar_konteks",
        "confidence": 0.85,
        "reply": "Maaf, aku hanya bisa membantu seputar menu, event, dan pemesanan di Himar Coffee Garut.",
    }


async def generate_chat_response(message: str) -> Dict[str, Any]:
    if not GROQ_API_KEY:
        logger.warning("GROQ_API_KEY not configured, using keyword fallback")
        return fallback_keyword_classifier(message)

    try:
        from groq import Groq

        await ensure_catalog_loaded()
        catalog_context = get_catalog_context()

        client = Groq(api_key=GROQ_API_KEY)

        messages = [
            {"role": "system", "content": f"{SYSTEM_PROMPT}\n\n{catalog_context}"},
            {"role": "user", "content": message},
        ]

        chat_completion = client.chat.completions.create(
            messages=messages,
            model="openai/gpt-oss-120b",
            temperature=0.3,
            max_tokens=700,
            response_format={"type": "json_object"},
        )

        raw_content = chat_completion.choices[0].message.content
        data = json.loads(raw_content)

        valid_intents = [
            "tanya_menu",
            "tanya_event",
            "pemesanan",
            "keluhan",
            "di_luar_konteks",
        ]
        intent = data.get("intent", "di_luar_konteks")
        if intent not in valid_intents:
            intent = "di_luar_konteks"

        return {
            "intent": intent,
            "confidence": float(data.get("confidence", 0.95)),
            "reply": str(
                data.get("reply", "Halo, ada yang bisa kubantu seputar Himar Coffee?")
            ),
        }

    except Exception as e:
        logger.error(f"Error calling Groq API: {e}. Falling back to keywords.")
        return fallback_keyword_classifier(message)
