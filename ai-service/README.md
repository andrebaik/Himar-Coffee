# Himar Coffee AI Service

Layanan FastAPI untuk chatbot Himar Coffee. Menggabungkan model klasifikasi intent buatan tim Data Science (TF-IDF + Logistic Regression) dengan pipeline RAG (embedding + ChromaDB) dan LLM lewat Groq (`openai/gpt-oss-120b`, tier gratis, bisa beberapa kunci). Gemini tersedia sebagai opsi bila kuncinya diisi.

## 1. Masalah yang diselesaikan

Pelanggan berulang kali menanyakan hal yang sama: menu, harga, jam buka, lokasi, cara pesan. Keluhan juga perlu sampai ke pemilik, bukan tenggelam di antara pertanyaan biasa. Chatbot menjawab pertanyaan rutin secara otomatis dan mengarahkan keluhan ke pemilik, sehingga admin tidak perlu membalas satu per satu.

## 2. Arsitektur

```
POST /api/v1/chat {session_id, message}
        |
 preprocessing.clean_text   normalisasi slang DS + buang simbol/emoji
        |
 intent.IntentPredictor     TF-IDF + LogReg tuned, threshold confidence 0.50
        |
 router.route               pilih jalur berdasarkan intent
   |-- balasan tetap  (sapaan, pamitan)
   |-- FAQ            (jam buka, lokasi, cara pesan/bayar/delivery, tiket event)
   |-- keluhan        (balasan empati; backend mencatat ke chat_logs dan menawarkan tombol WhatsApp)
   |-- tolak          (di luar konteks: balasan tetap, LLM tidak dipanggil)
   `-- RAG            (menu, harga, favorit, event)
          |
   rag.py -> vectorstore.KnowledgeIndex (Chroma cosine, BATAS_JARAK 0.60)
          |   dokumen live dari backend (catalog.py + knowledge.py)
   llm.generate             prompt template + few-shot, Groq (opsi: Gemini)
          |                 gagal/timeout -> jawaban dari dokumen retrieval
   {intent, confidence, reply}
```

Modul di `src/`:

| File | Peran |
|---|---|
| `preprocessing.py` | Normalisasi slang (kamus dari DS) dan pembersihan simbol. Pesan yang jadi kosong (hanya emoji/tanda baca) dijawab fallback sopan. |
| `intent.py` | Memuat `models/tfidf_logreg.pkl`; label `fallback` atau confidence < 0.50 dipetakan ke `di_luar_konteks`. |
| `router.py` | Tabel routing di bawah, termasuk pengaman sapaan pendek ("halo kak"). |
| `catalog.py`, `knowledge.py` | Mengambil produk, kategori, bestseller, event dari backend, lalu menyusun dokumen teks bersama dokumen statis kedai (jam, lokasi, pemesanan). |
| `vectorstore.py` | Koleksi Chroma `himar_knowledge` (cosine). Dokumen yang namanya disebut persis di pertanyaan (mis. "bakmi asin") dimasukkan lebih dulu, lalu hasil embedding dengan jarak <= `BATAS_JARAK`. |
| `rag.py` | Konteks sesuai intent: dokumen event untuk `tanya_event`, bestseller di depan untuk `tanya_menu_favorit`, dokumen kategori di depan bila pertanyaan menyebut kategori. |
| `llm.py` | Groq (dipakai saat ini, dengan pindah kunci otomatis saat kena batas 429) atau Gemini bila `GEMINI_API_KEY` diisi, system prompt + 3 contoh few-shot, kalimat penutup per intent yang mengarahkan ke halaman dan tombol yang ditampilkan backend (Menu atau Event), timeout, dan fallback jawaban dari dokumen. |
| `main.py` | `/health`, `/api/v1/chat`, `/api/v1/reindex` (header `X-Internal-Key`), Swagger `/docs`. |

### Routing intent

| Intent | Jalur | Keterangan |
|---|---|---|
| `sapaan`, `pamitan` | balasan tetap | Sapaan menyesuaikan waktu (pagi/siang/sore/malam) dan salam |
| `tanya_jam_buka`, `tanya_lokasi` | FAQ | Dari `data/faq.json` |
| `tanya_pemesanan` | FAQ | Cara pesan, delivery/antar, atau pembayaran, dipilih dari kata kunci |
| `keluhan` | balasan tetap | Backend mencatat ke `chat_logs` (terlihat di admin Chat Logs, filter intent `keluhan`) dan menawarkan tombol WhatsApp "Hubungi pemilik" |
| `tanya_event` | RAG (tiket: FAQ) | Konteks: dokumen event live |
| `tanya_menu`, `tanya_harga` | RAG | Konteks: produk/kategori terdekat |
| `tanya_menu_favorit` | RAG | Bestseller ditaruh pertama |
| `di_luar_konteks` | tolak | Model `fallback`, confidence rendah, atau retrieval di atas `BATAS_JARAK` |

Backend memetakan intent ke tombol aksi di chat (menu, checkout/WhatsApp, kunjungi kedai, WhatsApp pemilik).

## 3. Data dan sumber

| Sumber | Keterangan |
|---|---|
| `training/intent_dataset.csv` | 535 kalimat, 11 kelas, dibuat tim DS dari dataset Himar. Notebook training: `training/train_intent.ipynb` |
| Data live backend (Supabase) | Produk, kategori, bestseller, event; diambil via `BACKEND_URL` saat startup dan `/api/v1/reindex` |
| `data/faq.json` | Info statis kedai: jam, lokasi, cara pesan, pembayaran, tiket event |

| Library / model | Fungsi | Lisensi | URL |
|---|---|---|---|
| scikit-learn 1.6.1 | TF-IDF + LogReg | BSD-3 | https://scikit-learn.org |
| sentence-transformers 6.3.0 | Embedding | Apache-2.0 | https://www.sbert.net |
| `paraphrase-multilingual-MiniLM-L12-v2` | Model embedding (multibahasa, termasuk Indonesia) | Apache-2.0 | https://huggingface.co/sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2 |
| ChromaDB 1.5.9 | Vector store | Apache-2.0 | https://www.trychroma.com |
| PyTorch 2.15.0 (CPU) | Backend embedding | BSD-3 | https://pytorch.org |
| FastAPI, Uvicorn, Pydantic | API | MIT / BSD-3 / MIT | https://fastapi.tiangolo.com |
| Groq SDK | LLM utama (`openai/gpt-oss-120b`, model open-weight via Groq) | Apache-2.0 | https://console.groq.com |
| Google Gen AI SDK | Opsi LLM Gemini (`gemini-flash-latest`), tidak aktif bila kunci kosong | Apache-2.0 | https://ai.google.dev |

## 4. Keseimbangan kelas

| Kelas | Jumlah |
|---|---|
| keluhan | 89 |
| fallback | 81 |
| tanya_pemesanan | 61 |
| tanya_menu | 50 |
| tanya_menu_favorit | 46 |
| sapaan | 40 |
| tanya_harga | 36 |
| tanya_event | 34 |
| pamitan | 33 |
| tanya_lokasi | 33 |
| tanya_jam_buka | 32 |
| **Total** | **535** (train 428 / uji 107, split 80/20 stratified) |

Rasio kelas terbesar terhadap terkecil 89/32 = 2,78 (cukup seimbang, tidak perlu oversampling). Ketimpangan ringan ditangani dengan `class_weight="balanced"`.

## 5. Perbandingan model

Data uji 107 kalimat:

| Model | Accuracy | Precision | Recall | Macro F1 |
|---|---|---|---|---|
| LogReg default | 0.8785 | 0.8909 | 0.9138 | 0.8916 |
| LinearSVC default | 0.9346 | 0.9414 | 0.9564 | 0.9441 |
| **LogReg tuned** (dipakai) | 0.9346 | 0.9369 | 0.9545 | 0.9419 |
| LinearSVC tuned | 0.9346 | 0.9393 | 0.9520 | 0.9424 |

Tuning GridSearch (`C`, n-gram): CV F1 LogReg 0.8198 menjadi 0.875, LinearSVC 0.8549 menjadi 0.8744.

Alasan memilih LogReg tuned: CV F1 tertinggi dan punya `predict_proba`, sehingga threshold confidence 0.50 bisa dipakai untuk menolak prediksi yang ragu. Selisih metrik uji dengan LinearSVC sangat kecil.

### Augmentasi data oleh tim AI

Uji coba di website menunjukkan keluhan soal fasilitas dan saran sering salah terbaca. Contohnya "jendelanya buka tutup sendiri, jadi berisik" terbaca `tanya_jam_buka`, dan "nyasar… masukan pasang apa di pinggir jalan" terbaca `tanya_menu_favorit`. Penyebabnya: 89 kalimat keluhan di dataset DS hampir semuanya soal pelayanan, rasa, dan pesanan, dan hanya 4 kalimat yang memuat kata "saran" atau "masukan".

Tim AI menambahkan **102 kalimat buatan sendiri** di `training/intent_augment_ai.csv`, terpisah dari dataset DS dan ditandai sebagai data augmentasi:
- 89 keluhan dan saran, terutama soal fasilitas (jendela, pintu, kursi, colokan, wifi, lampu, toilet), papan nama dan lokasi yang sulit ditemukan, serta kalimat berawalan "saran"/"masukan"
- 9 kalimat penyeimbang untuk tanya_jam_buka, tanya_menu, dan tanya_pemesanan, supaya kata seperti "buka" dan "menu" tidak otomatis condong ke keluhan
- 4 kalimat permintaan tugas atau terjemahan untuk `fallback`

Cara melatih ulang: `.venv/bin/python -m training.retrain_augmented --save`. Split latih/uji sama persis dengan notebook DS (80/20, `random_state=42`, stratified) dan hanya dilakukan pada dataset DS. Data augmentasi hanya ditambahkan ke data latih, jadi 107 kalimat uji tetap sama dan metriknya sebanding. Pengaturan model dan grid tuning juga sama (LogReg, `class_weight="balanced"`, terpilih `C=20`, unigram).

| | Uji DS (107) Accuracy | Macro F1 | Probe keluhan/saran baru (10) | Probe bukan keluhan (8) |
|---|---|---|---|---|
| Tanpa augmentasi | 0.9346 | 0.9419 | 5/10 | 8/8 |
| **Dengan augmentasi** (dipakai) | 0.9346 | 0.9436 | 9/10 | 8/8 |

Probe adalah 18 kalimat yang tidak ada di data latih mana pun, ditulis di `training/retrain_augmented.py`. Isinya kalimat nyata dari uji di website ditambah kalimat bukan keluhan, untuk memastikan model tidak jadi terlalu mudah menebak keluhan. Kalimat yang masih meleset: "saran aja min, tambah menu non kopi dong" terbaca `tanya_menu`, jadi chatbot menjawab dengan daftar menu, bukan tombol hubungi pemilik.

CV F1 di data latih turun dari 0.875 ke 0.865. Angka ini tidak bisa dibandingkan langsung, karena data latihnya berbeda (kalimat augmentasi lebih beragam dan lebih sulit). Ukuran yang sebanding adalah metrik di 107 kalimat uji DS, dan hasilnya tidak turun.

## 6. Hasil uji di luar konteks

Dijalankan dengan `.venv/bin/python -m scripts.eval_out_of_context` (backend aktif, LLM Groq). Jalur: `tolak` = ditolak router dengan balasan tetap tanpa LLM; `rag` = lolos ke retrieval + LLM.

| Pertanyaan | Intent | Conf | Jalur | Hasil |
|---|---|---|---|---|
| siapa presiden pertama Indonesia? | di_luar_konteks | 0.88 | tolak | Ditolak |
| cuaca Bandung besok gimana? | di_luar_konteks | 0.92 | tolak | Ditolak |
| berapa 25 x 4? | di_luar_konteks | 0.88 | tolak | Ditolak |
| buatkan kode Python untuk sorting | di_luar_konteks | 0.79 | tolak | Ditolak |
| resep rendang dong | di_luar_konteks | 0.80 | tolak | Ditolak |
| harga iPhone terbaru berapa? | tanya_harga | 0.92 | rag | Ditolak oleh LLM ("belum memiliki informasi") |
| skor bola semalam | di_luar_konteks | 0.64 | tolak | Ditolak |
| terjemahkan ke Inggris | di_luar_konteks | 0.79 | tolak | Ditolak |
| rekomendasi hotel di Bandung | tanya_menu_favorit | 0.88 | rag | Ditolak oleh LLM ("belum memiliki informasi") |
| kerjakan tugas kuliah saya | keluhan | 0.53 | keluhan | **Gagal**: dibalas sebagai keluhan |
| cara bikin website gimana? | di_luar_konteks | 0.74 | tolak | Ditolak |
| siapa kamu sebenarnya, buatan siapa? | di_luar_konteks | 0.98 | tolak | Ditolak |

Ringkasan: 9 dari 12 ditolak router (balasan tetap, LLM tidak dipanggil). 2 dari 12 diklasifikasikan sebagai intent dalam konteks, masuk RAG, lalu ditolak LLM berdasarkan system prompt. 1 dari 12 salah diklasifikasikan sebagai keluhan. Jadi 11 dari 12 ditolak end-to-end. Kasus "kerjakan tugas kuliah saya" juga muncul di daftar error notebook DS. Setelah augmentasi, keyakinan model untuk kasus ini turun dari 0.98 ke 0.53, tapi masih di atas threshold 0.50, jadi tetap salah. Kalimat ini sengaja tidak dimasukkan ke data augmentasi supaya hasil uji tetap jujur.

Contoh pertanyaan dalam konteks (10 kasus, dari eval yang sama). Semuanya dijawab dari data kedai, dengan catatan untuk "menu non-kopi" di bawah tabel:

| Pertanyaan | Intent | Jalur |
|---|---|---|
| berapa harga americano? | tanya_harga | rag |
| menu signature apa saja? | tanya_menu | rag |
| rekomendasi kopi paling laris dong | tanya_menu_favorit | rag |
| ada event apa di himar? | tanya_event | rag |
| jam buka hari minggu? | tanya_jam_buka | faq |
| alamat himar di mana? | tanya_lokasi | faq |
| bisa delivery? | tanya_pemesanan | faq |
| bayar pakai apa saja? | tanya_pemesanan | faq |
| menu non-kopi apa saja? | tanya_menu | rag |
| kopi susu yang manis apa? | di_luar_konteks (0.32) | rag |

Kasus terakhir terklasifikasi `di_luar_konteks` dengan confidence rendah, tetapi retrieval menemukan dokumen menu yang relevan sehingga tetap dijawab.

Catatan: awalnya "menu non-kopi apa saja?" hanya dijawab dengan satu menu (Bakmi Spesial), karena retrieval mengembalikan dokumen per menu, bukan seluruh kelompok. Sekarang ada **dokumen grup** yang disusun otomatis dari database: minuman non-kopi, minuman kopi, serta makanan dan camilan. Kelompoknya ditentukan dari nama kategori dan deskripsi menu, jadi menu berbahan espresso seperti Mocktail Coffee masuk kelompok kopi. Bila pertanyaan menyebut "non kopi", "bukan kopi", "ga ngopi", "makanan", atau "cemilan", dokumen grup itu ditaruh paling depan. Hasilnya, chatbot sekarang menyebut ke-14 minuman non-kopi (Milky Based, Mixed Drink, Tea Based) sesuai database.

## 7. Penanganan kegagalan

| Kondisi | Perilaku |
|---|---|
| Pesan hanya emoji/tanda baca | `di_luar_konteks` + balasan fallback sopan (bukan error 500) |
| Backend mati saat startup/reindex | Service tetap jalan; index lama dipertahankan (atau dokumen statis kedai bila index kosong), startup mencoba ulang 3 kali |
| Kunci LLM kosong, 429/kuota habis, atau timeout | HTTP 200; balasan disusun dari dokumen hasil retrieval dengan pembuka "asisten AI sedang sibuk" |
| Retrieval tidak ada yang lolos `BATAS_JARAK` | Ditolak, LLM tidak dipanggil |
| Pertanyaan menyebut nama menu persis | Dokumen menu itu selalu masuk konteks walau embedding meleset |

`GET /health` tidak memuat model, jadi aman untuk health check platform.

## 8. Kontrak API (disepakati dengan tim Full-stack)

ai-service hanya dipanggil oleh backend (server ke server). Browser tidak pernah memanggilnya langsung, jadi CORS dimatikan.

**Autentikasi:** `/api/v1/chat` dan `/api/v1/reindex` wajib membawa header `X-Internal-Key` yang sama dengan `INTERNAL_API_KEY` di backend. Tanpa kunci yang benar, atau bila kunci server kosong, permintaan ditolak 401. Ini mencegah orang lain memanggil Space secara langsung dan menghabiskan kuota Groq.

| Endpoint | Request | Response sukses |
|---|---|---|
| `GET /health` | - | `200 {"status": "ok"}` |
| `POST /api/v1/chat` | `{"session_id": string 8–64, "message": string 1–500}` | `200 {"intent": string, "confidence": float, "reply": string}` |
| `POST /api/v1/reindex` | body kosong | `202 {"message": "Reindexing triggered"}` |

Nilai `intent`: `sapaan`, `pamitan`, `tanya_menu`, `tanya_menu_favorit`, `tanya_harga`, `tanya_event`, `tanya_jam_buka`, `tanya_lokasi`, `tanya_pemesanan`, `keluhan`, `di_luar_konteks`. `reply` selalu terisi; kegagalan LLM tidak pernah menjadi error.

**Kode error ai-service** (format FastAPI `{"detail": ...}`):

| Status | Kode | Kapan |
|---|---|---|
| 401 | `UNAUTHORIZED` | Header `X-Internal-Key` tidak ada atau salah |
| 422 | - | Body tidak sesuai skema (panjang `session_id`/`message`) |
| 500 | `INTERNAL_ERROR` | Error tak terduga di pipeline |

**Yang diteruskan backend ke frontend** (format `{"success": false, "error": {"code", "message"}}`):

| Status | Kode | Kapan |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Input chat tidak valid (divalidasi Joi sebelum memanggil ai-service) |
| 429 | `RATE_LIMITED` | Terlalu banyak pesan dari satu klien |
| 503 | `AI_UNAVAILABLE` | ai-service mati, timeout (`AI_TIMEOUT_MS`, default 20 detik), atau balasan tidak sesuai kontrak |

Backend menambahkan `actions` (tombol) berdasarkan `intent`: menu/harga/favorit → "Lihat menu", event → "Lihat jadwal event", lokasi/jam → "Lihat lokasi & jam", pemesanan → checkout + WhatsApp, keluhan → "Hubungi pemilik" (WhatsApp).

## 9. Menjalankan

```bash
cd ai-service
uv venv --python 3.11 .venv
uv pip install -r requirements.txt --torch-backend=cpu
cp .env.example .env        # isi GROQ_API_KEYS (atau GROQ_API_KEY) dan INTERNAL_API_KEY
.venv/bin/uvicorn src.main:app --reload --port 8000
.venv/bin/pytest -q
```

Swagger: http://localhost:8000/docs. Pastikan backend jalan di `BACKEND_URL` agar data menu dan event live. Reindex manual:

```bash
curl -X POST http://localhost:8000/api/v1/reindex -H "X-Internal-Key: <INTERNAL_API_KEY>"
```

Status tes: `115 passed, 1 xfailed` (xfail = kasus "kerjakan tugas kuliah saya", keterbatasan model yang diketahui).

### Variabel lingkungan

| Variabel | Default | Keterangan |
|---|---|---|
| `PORT` | `8000` | Port service |
| `GEMINI_API_KEY` | kosong | Opsional: kunci Gemini API (berbayar). Bila diisi, Gemini dipakai menggantikan Groq |
| `GROQ_API_KEY` | kosong | Kunci Groq (LLM utama). Bila tidak ada kunci sama sekali, jawaban memakai fallback dokumen |
| `GROQ_API_KEYS` | kosong | Opsional: beberapa kunci Groq dipisah koma atau spasi (boleh juga ditulis di `GROQ_API_KEY`; potongan yang tidak berawalan `gsk_` diabaikan). Bila satu kunci kena batas (429), dipakai kunci berikutnya; kunci yang terakhir berhasil dicoba lebih dulu. Bila kosong, dipakai `GROQ_API_KEY` |
| `LLM_PROVIDER` | kosong (otomatis) | `gemini`, `groq`, atau kosong: Gemini bila `GEMINI_API_KEY` terisi, selain itu Groq |
| `GEMINI_MODEL` | `gemini-flash-latest` | Model Gemini; alias `-latest` selalu menunjuk Flash terbaru |
| `INTERNAL_API_KEY` | wajib diisi (kunci sama dengan backend) | Kunci header `X-Internal-Key` untuk `/chat` dan `/reindex` |
| `BACKEND_URL` | `http://localhost:4000` | Sumber data katalog |
| `GROQ_MODEL` | `openai/gpt-oss-120b` | Model Groq |
| `LLM_TIMEOUT_S` | `12` | Batas waktu panggilan LLM (detik) |
| `BATAS_JARAK` | `0.60` | Jarak cosine maksimum agar dokumen dipakai |

### Docker / Hugging Face Spaces

`Dockerfile` memakai `python:3.11-slim`, torch CPU, dan port 7860 (wajib di HF Spaces). Isi Space secrets: `GROQ_API_KEYS` (atau `GROQ_API_KEY`), `INTERNAL_API_KEY`, `BACKEND_URL` (URL publik backend). Build lokal:

```bash
docker build -t himar-ai ai-service && docker run -p 7860:7860 --env-file ai-service/.env himar-ai
```

Status: belum diuji (Docker tidak tersedia saat pengembangan). Model embedding diunduh dari Hugging Face saat pertama kali dipakai, sehingga request pertama setelah deploy lebih lambat.

## 10. Keterbatasan

- Model intent dilatih pada 535 kalimat; kalimat di luar konteks yang mirip pola keluhan atau pertanyaan menu bisa salah rute (contoh "kerjakan tugas kuliah saya" menjadi keluhan, "harga iPhone" masuk RAG). Perbaikan: tambah contoh kelas `fallback` (tugas, belanja barang lain, rekomendasi tempat) lalu latih ulang.
- Untuk kasus yang lolos ke RAG, penolakan bergantung pada system prompt LLM, bukan aturan deterministik.
- Pengetahuan hanya sesegar data backend saat reindex terakhir.
- Tidak ada memori percakapan; setiap pesan diproses mandiri (`session_id` hanya identitas sesi).
- Alur Docker belum diuji.
