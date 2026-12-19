# Image untuk Hugging Face Spaces (SDK Docker). Port wajib 7860.
FROM python:3.11-slim

ENV PYTHONUNBUFFERED=1 \
    PORT=7860 \
    HF_HOME=/home/user/.cache/huggingface

RUN useradd -m -u 1000 user
WORKDIR /home/user/app

COPY --chown=user requirements.txt .
# torch versi CPU dulu (jauh lebih kecil dari build CUDA), lalu sisa dependensi
RUN pip install --no-cache-dir torch==2.15.0 --index-url https://download.pytorch.org/whl/cpu \
 && pip install --no-cache-dir -r requirements.txt

COPY --chown=user src ./src
COPY --chown=user data ./data
COPY --chown=user models ./models

RUN mkdir -p /home/user/app/vectorstore && chown -R user:user /home/user/app

USER user
EXPOSE 7860
CMD ["sh", "-c", "uvicorn src.main:app --host 0.0.0.0 --port ${PORT}"]
