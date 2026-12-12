import asyncio
import logging
import os
from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException, Header, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from .config import INTERNAL_API_KEY
from . import rag
from .rag import refresh_index, refresh_with_retry
from .router import route

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("main")
_background: set = set()

@asynccontextmanager
async def lifespan(app: FastAPI):
    task = None
    if os.environ.get("AI_SKIP_STARTUP_INDEX") != "1":
        task = asyncio.create_task(refresh_with_retry())
    yield
    if task and not task.done():
        task.cancel()

app = FastAPI(
    title="Himar Coffee Garut AI Service",
    description="Chatbot Himar Coffee Garut: klasifikasi intent, FAQ, dan RAG (ChromaDB + LLM). Swagger di /docs.",
    version="1.0.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class ChatRequest(BaseModel):
    session_id: str = Field(..., min_length=8, max_length=64)
    message: str = Field(..., min_length=1, max_length=500)

class ChatResponse(BaseModel):
    intent: str
    confidence: float
    reply: str

@app.get("/health")
async def health_check():
    return {"status": "ok"}

@app.post("/api/v1/chat", response_model=ChatResponse)
async def chat_endpoint(req: ChatRequest):
    try:
        result = await route(req.message, rag=rag.answer)
        return ChatResponse(
            intent=result["intent"],
            confidence=result["confidence"],
            reply=result["reply"]
        )
    except Exception as e:
        logger.error(f"Chat endpoint error: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail={"code": "INTERNAL_ERROR", "message": "Gagal memproses pesan"}
        )

@app.post("/api/v1/reindex", status_code=status.HTTP_202_ACCEPTED)
async def reindex_endpoint(x_internal_key: str = Header(None)):
    if not x_internal_key or x_internal_key != INTERNAL_API_KEY:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"code": "UNAUTHORIZED", "message": "Kunci internal tidak valid"}
        )

    # Trigger reindexing asynchronously in background
    t = asyncio.create_task(refresh_index())
    _background.add(t)
    t.add_done_callback(_background.discard)
    return {"message": "Reindexing triggered"}

if __name__ == "__main__":
    import uvicorn
    from .config import PORT
    uvicorn.run("src.main:app", host="0.0.0.0", port=PORT, reload=True)
