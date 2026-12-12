import os
from dotenv import load_dotenv

load_dotenv()

PORT = int(os.getenv("PORT", "8000"))
GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
INTERNAL_API_KEY = os.getenv("INTERNAL_API_KEY", "himar_internal_2024_secret_key")
BACKEND_URL = os.getenv("BACKEND_URL", "http://localhost:4000")
BATAS_JARAK = float(os.getenv("BATAS_JARAK", "0.60"))
LLM_PROVIDER = os.getenv("LLM_PROVIDER", "groq").strip().lower()
GROQ_MODEL = os.getenv("GROQ_MODEL", "openai/gpt-oss-120b")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "qwen2.5:1.5b")
OLLAMA_HOST = os.getenv("OLLAMA_HOST", "http://localhost:11434")
LLM_TIMEOUT_S = float(os.getenv("LLM_TIMEOUT_S", "12"))
