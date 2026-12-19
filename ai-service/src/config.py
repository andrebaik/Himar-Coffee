import os
from dotenv import load_dotenv

load_dotenv()

PORT = int(os.getenv("PORT", "8000"))
GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
# Beberapa kunci Groq dipisah koma; saat satu kunci kena batas (429) dipakai kunci berikutnya.
GROQ_API_KEYS = os.getenv("GROQ_API_KEYS", "")
INTERNAL_API_KEY = os.getenv("INTERNAL_API_KEY", "")
BACKEND_URL = os.getenv("BACKEND_URL", "http://localhost:4000")
BATAS_JARAK = float(os.getenv("BATAS_JARAK", "0.60"))
GROQ_MODEL = os.getenv("GROQ_MODEL", "openai/gpt-oss-120b")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
# Alias "-latest" selalu menunjuk model Flash terbaru; bisa diganti ke nama model tertentu.
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-flash-latest")
# gemini | groq | kosong = otomatis (Gemini bila GEMINI_API_KEY terisi, selain itu Groq)
LLM_PROVIDER = os.getenv("LLM_PROVIDER", "").strip().lower()
LLM_TIMEOUT_S = float(os.getenv("LLM_TIMEOUT_S", "12"))
