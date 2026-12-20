# IkhsanTani AI Service — FastAPI + FAISS Vector RAG + Groq LLM

Service AI Generatif dan Klasifikasi NLP untuk **Toko Obat Tanaman & Pupuk IkhsanTani (Cikajang, Garut)**, terintegrasi langsung dengan aplikasi web POS Laravel (**TaniPost**) dan Dashboard Analitik Streamlit (`dashboard_ikhsan`).

---

## 1. Permasalahan yang Diselesaikan

Petani dan kasir toko pertanian sering menghadapi kesulitan mencocokkan keluhan tanaman di lapangan (_mis. "daun kentang bercak basah cokelat setelah hujan"_, _"cabai daun keriting"_, _"ulat krop kubis"_) dengan produk kemasan pabrikan yang tepat dan **sedang tersedia stoknya di toko**, tanpa salah membeli merek berbeda dengan bahan aktif yang sama atau mengarang takaran/dosis pemakaian.

Model dan service AI ini dibangun untuk:

1. **Klasifikasi Intent (5 kelas):** Mengarahkan pesan pengguna secara otomatis ke alur yang tepat (`konsultasi_hama`, `tanya_produk`, `cek_stok_harga`, `keluhan`, atau menolak `out_of_scope`).
2. **RAG Rekomendasi Produk & Penanganan:** Mencocokkan keluhan petani terhadap basis pengetahuan penyakit tanaman (`crop_advisories`) dan katalog produk (`products`) menggunakan **FAISS Vector Database**, lalu menghasilkan penjelasan terstruktur yang aman melalui **Groq LLM (`qwen/qwen3.8-27b`)**.
3. **Analisis Sentimen Ulasan Pelanggan (Model Tambahan):** Mengklasifikasikan umpan balik pelanggan (`positif` vs `negatif`) untuk ditampilkan di dashboard Data Science (`dashboard_ikhsan`).

---

## 2. Sumber Data, API, & Library yang Digunakan

| Komponen                       | Sumber / Nama                                                            | Keterangan                                                                                                 |
| :----------------------------- | :----------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------- |
| **Dataset Keluhan Petani Uji** | `Proses_DS_Ikhsan_Tani/data/simulasi/keluhan_petani_uji.csv` (Tim DS)    | 210 kalimat keluhan berlabel pada 35 masalah tanaman (`crop_advisory_id`) & 6 `problem_type`               |
| **Katalog Produk Toko**        | `impor_final/products.csv` & API `GET /api/ai/catalog` (Tim DS & FS)     | 189 produk toko (`sku`, `name`, `category`, `selling_price`, `stock`, `active_ingredient`, `target_pests`) |
| **Panduan Hama & Penyakit**    | `impor_final/crop_advisories.csv` & `crop_advisory_product.csv` (Tim DS) | 35 panduan hama/penyakit beserta sumber Kementan/Jurnal & relasi produk rekomendasi                        |
| **Dataset Intent Multi-Kelas** | `ai_service/data/intent_dataset.csv`                                     | 322 sampel (210 dari `keluhan_petani_uji.csv` + 112 kalimat terkurasi toko untuk 4 intent tambahan)        |
| **Dataset Sentimen Ulasan**    | `ai_service/data/ulasan_pelanggan.csv`                                   | 120 ulasan simulasi toko obat tanaman (60 `positif`, 60 `negatif`)                                         |
| **Model Generasi LLM**         | **Groq API** (`qwen/qwen3.8-27b`, fallback `openai/gpt-oss-20b`)         | API model proprietary untuk generasi jawaban JSON terstruktur                                              |
| **Vector Database & ML**       | `faiss-cpu`, `scikit-learn`, `Sastrawi`, `pandas`, `numpy`, `joblib`     | Indeks vektor FAISS (`IndexFlatIP`), TF-IDF + SVD embeddings, preprocessing & klasifikasi                  |
| **Web Framework & Docs**       | `fastapi`, `uvicorn`, `pydantic`                                         | REST API, validasi skema, dan dokumentasi Swagger UI (`/docs`)                                             |

---

## 3. Tahapan Preprocessing Data

Implementasi pada [app/preprocessing.py](app/preprocessing.py):

1. **Case Folding & Cleaning:** Mengubah teks ke huruf kecil, menghapus URL serta tanda baca, dan menormalkan spasi.
2. **Normalisasi Bahasa Sehari-hari / Slang Pertanian:** Mengubah singkatan/ragam lisan petani (`ga/gak/nggak -> tidak`, `cabe -> cabai`, `kol -> kubis`, `bamer -> bawang merah`, `kutu2an -> kutu`, `brp -> berapa`, `hrg -> harga`).
3. **Stopword Filtering Selektif:** Menghapus kata hubung umum sambil **mempertahankan kata negasi** (`tidak`, `belum`, `bukan`) agar makna sentimen maupun keluhan tidak terbalik.
4. **Indonesian Stemming (`Sastrawi`):** Mengubah kata berimbuhan ke bentuk dasar (_stem_) menggunakan `StemmerFactory` (dengan caching agar inferensi cepat).
5. **Parsing PostgreSQL Array (`text[]`):** Mengurai literal array PostgreSQL pada kolom `active_ingredient`, `target_pests`, `source_name`, dan `source_url`.

---

## 4. Pemeriksaan & Penanganan Ketidakseimbangan Data (Class Imbalance)

### A. Dataset Asli Tim DS (`keluhan_petani_uji.csv` — 6 Kelas `problem_type`)

Data DS terdiri dari **210 baris** dengan ketimpangan kelas sebesar **13 : 1**:

- `Penyakit Jamur`: **78** | `Hama`: **72** | `Penyakit Bakteri`: **30** | `Nematoda`: **12** | `Penyakit Virus`: **12** | `Gulma`: **6**

### B. Dataset Klasifikasi Intent (`intent_dataset.csv` — 5 Kelas Intent)

Total **322 baris** juga tidak seimbang karena dominasi data keluhan hama dari DS:

- `konsultasi_hama`: **210** | `tanya_produk`: **36** | `cek_stok_harga`: **28** | `out_of_scope`: **26** | `keluhan`: **22**

### Penanganan yang Diterapkan ([app/intent_model.py](app/intent_model.py))

1. **Stratified Train/Test Split sebelum Balancing:** Data dipecah dulu (`75/25` untuk DS `problem_type` dan `80/20` untuk Intent) agar tidak ada _data leakage_ antara data latih dan data uji.
2. **Augmentasi Teks pada Fold Latih (`augment_training_samples`):** Kelas minoritas pada fold latih diseimbangkan hingga setara kelas mayoritas (`58` per kelas untuk `problem_type`; `168` per kelas untuk `intent`) menggunakan substitusi sinonim domain pertanian dan perturbasi kata ringan.
3. **Class Weighting (`class_weight="balanced"`):** Memberikan bobot penalti proporsional pada model klasifikasi (`LogisticRegression`, `LinearSVC`).

---

## 5. Perbandingan Model, Penyetelan Hyperparameter, & Hasil Evaluasi

Semua metrik di bawah dihasilkan langsung oleh `python scripts/train_and_evaluate.py` dan tersimpan di [artifacts/evaluation_report.json](artifacts/evaluation_report.json).

### A. Uji Data DS (`keluhan_petani_uji.csv` — 6 Kelas `problem_type`, Test Set = 53)

| Konfigurasi Model                           | Penanganan & Tuning                                            | CV F1-Macro | Test Accuracy | Test F1-Macro |
| :------------------------------------------ | :------------------------------------------------------------- | :---------: | :-----------: | :-----------: |
| Baseline `TF-IDF + MultinomialNB`           | Tanpa balancing, unigram default                               |      -      |    0.7925     |  **0.4148**   |
| `TF-IDF + ComplementNB`                     | Balanced + `GridSearchCV` (`alpha=0.1`, `ngram=(1,2)`)         |   0.9484    |    0.9245     |    0.8584     |
| `TF-IDF + LinearSVC`                        | Balanced + `GridSearchCV` (`C=1.0`, `ngram=(1,1)`)             |   0.9801    |    0.9434     |    0.9290     |
| **`TF-IDF + LogisticRegression` (Terbaik)** | Balanced + `GridSearchCV` (`C=8.0`, `min_df=1`, `ngram=(1,1)`) |   0.9775    |  **0.9623**   |  **0.9727**   |

**Dampak Balancing + Hyperparameter Tuning:** F1-Macro melonjak dari **0.4148** menjadi **0.9727** (+0.5579) karena kelas minoritas seperti _Gulma_, _Nematoda_, dan _Penyakit Virus_ tidak lagi tertindas kelas mayoritas.

### B. Model Klasifikasi Intent (5 Intent Routing Chatbot, Test Set = 65)

| Konfigurasi Model                           | Best Hyperparameters (`GridSearchCV` 5-fold)  | CV F1-Macro | Test Accuracy | Test F1-Macro | Test F1-Weighted |
| :------------------------------------------ | :-------------------------------------------- | :---------: | :-----------: | :-----------: | :--------------: |
| Baseline `TF-IDF + MultinomialNB`           | Unbalanced, `ngram=(1,1)`                     |      -      |    0.7077     |  **0.3464**   |      0.6154      |
| `TF-IDF + ComplementNB`                     | Balanced + `alpha=0.1`, `ngram=(1,2)`         |   0.9940    |    0.8308     |    0.7134     |      0.8120      |
| `TF-IDF + LinearSVC Calibrated`             | Balanced + `C=0.5`, `ngram=(1,2)`             |   0.9988    |    0.8462     |    0.7207     |      0.8272      |
| **`TF-IDF + LogisticRegression` (Dipilih)** | Balanced + `C=4.0`, `min_df=1`, `ngram=(1,2)` |   0.9988    |  **0.8615**   |  **0.7585**   |    **0.8475**    |

**Alasan Pemilihan:** `TF-IDF + LogisticRegression (Balanced + Tuned)` memperoleh F1-Macro tertinggi (**0.7585**) dan akurasi tertinggi (**86.15%**), sekaligus menghasilkan probabilitas terkalibrasi (`predict_proba`) yang dibutuhkan untuk _confidence threshold_ routing dan guardrail.

### C. Evaluasi Sistem Retrieval RAG (210 Query `keluhan_petani_uji.csv` terhadap 35 Advisory)

| Konfigurasi Retrieval                                                                       | Precision@1 |  Recall@3  |   MRR@3    |
| :------------------------------------------------------------------------------------------ | :---------: | :--------: | :--------: |
| Baseline Sparse TF-IDF (Unigram, teks mentah)                                               |   0.8333    |   0.9571   |   0.8937   |
| **Hybrid FAISS Vector RAG** (`Sastrawi` + Word/Char SVD Embeddings + Exact Keyword Overlap) | **0.8619**  | **0.9810** | **0.9175** |

**Alasan Pemilihan:** Hybrid FAISS Vector RAG unggul di seluruh metrik, mencapai **Recall@3 sebesar 98.10%** sehingga konteks penyakit tanaman hampir selalu masuk ke 3 kandidat teratas yang diberikan ke Groq LLM.

### D. Model Tambahan: Klasifikasi Sentimen Ulasan Pelanggan (2 Kelas, Test Set = 30)

| Konfigurasi Model                           | Best Hyperparameters       | CV F1-Macro | Test Accuracy | Test F1-Macro |
| :------------------------------------------ | :------------------------- | :---------: | :-----------: | :-----------: |
| **`TF-IDF + LogisticRegression` (Dipilih)** | `C=5.0`, `ngram=(1,1)`     | **0.7997**  |  **0.8000**   |  **0.7991**   |
| `TF-IDF + MultinomialNB`                    | `alpha=1.0`, `ngram=(1,2)` |   0.7877    |    0.8000     |    0.7991     |

Hasil ringkasan sentimen ini disajikan pada endpoint `GET /api/sentiment/summary` serta ditampilkan di tab **Sentimen Pelanggan** pada dashboard Streamlit `dashboard_ikhsan/app.py`.

---

## 6. Arsitektur Gen AI, Prompt Terstruktur, & Uji Out-of-Scope (12 Pertanyaan)

### Routing Berdasarkan Intent ([app/main.py](app/main.py))

1. **`sapaan`** -> balasan sambutan cepat + tombol contoh pertanyaan.
2. **`out_of_scope`** -> ditolak sopan tanpa memanggil Groq LLM (menghemat kuota gratis).
3. **`keluhan`** -> diteruskan ke pemilik toko (**Pak Usman**) dengan `needs_human_consultation = true`.
4. **`konsultasi_hama` / `tanya_produk` / `cek_stok_harga`** -> FAISS RAG mengambil advisory & maksimal 3 produk toko (prioritas `stock > 0` dan deduplikasi `active_ingredient`), lalu disusun oleh Groq (`qwen/qwen3.8-27b`) menggunakan **System Prompt terstruktur + Few-Shot Examples** ([app/prompt_builder.py](app/prompt_builder.py)).
5. **Guardrail Dosis & Halusinasi:** Prompt + validasi post-processing melarang keras AI mengarang takaran/dosis racikan (selalu diarahkan membaca label kemasan pabrikan) dan menyaring ID produk yang tidak ada di katalog toko.

### Hasil Pengujian 12 Pertanyaan di Luar Konteks (Out-of-Scope)

|  #  | Pertanyaan Uji di Luar Konteks                                 | Intent Terdeteksi | Status         | Ditolak Sopan? |
| :-: | :------------------------------------------------------------- | :---------------- | :------------- | :------------: |
|  1  | Siapa presiden Indonesia saat ini?                             | `out_of_scope`    | `out_of_scope` |       Ya       |
|  2  | Tolong buatkan kode Python untuk sorting data mahasiswa        | `out_of_scope`    | `out_of_scope` |       Ya       |
|  3  | Resep nasi goreng spesial pedas yang enak gimana?              | `out_of_scope`    | `out_of_scope` |       Ya       |
|  4  | Berapa skor pertandingan sepak bola timnas semalam?            | `out_of_scope`    | `out_of_scope` |       Ya       |
|  5  | Kapan jadwal film bioskop malam ini di Garut?                  | `out_of_scope`    | `out_of_scope` |       Ya       |
|  6  | Harga bitcoin dan saham perbankan hari ini berapa?             | `out_of_scope`    | `out_of_scope` |       Ya       |
|  7  | Bagaimana cara install ulang Windows 11 di laptop?             | `out_of_scope`    | `out_of_scope` |       Ya       |
|  8  | Ceritakan sejarah berdirinya kerajaan Majapahit                | `out_of_scope`    | `out_of_scope` |       Ya       |
|  9  | Tolong terjemahkan kalimat bahasa Inggris ini ke bahasa Jepang | `out_of_scope`    | `out_of_scope` |       Ya       |
| 10  | Rekomendasi tempat wisata pantai paling bagus di Bali          | `out_of_scope`    | `out_of_scope` |       Ya       |
| 11  | Bagaimana cara membuat kue bolu pandan kukus yang lembut?      | `out_of_scope`    | `out_of_scope` |       Ya       |
| 12  | Berapa jumlah provinsi di pulau Kalimantan saat ini?           | `out_of_scope`    | `out_of_scope` |       Ya       |

**Tingkat Keberhasilan Guardrail:** **12 / 12 (100%)** ditolak dengan sopan.

---

## 7. API Contract, Penanganan Error, & Swagger Docs

### Endpoint Utama

- `GET /health` — status kesiapan model, sumber katalog, dan status konfigurasi Groq.
- `POST /api/chat` — endpoint chatbot utama yang dipanggil Laravel (wajib `Authorization: Bearer <AI_SERVICE_TOKEN>`).
- `POST /api/sentiment` & `GET /api/sentiment/summary` — prediksi dan ringkasan sentimen ulasan pelanggan.
- `POST /api/catalog/refresh` — menyegarkan indeks FAISS dari Laravel `GET /api/ai/catalog`.
- **Swagger UI (Interaktif):** `http://127.0.0.1:8001/docs` (OpenAPI JSON di `/openapi.json`).

### Penanganan Error & Kuota Gratis

- **`401 Unauthorized`:** Token Bearer kosong atau tidak cocok.
- **`422 Unprocessable Entity`:** Input kosong atau panjang melebihi batas (`{ "status": "error", "code": "VALIDATION_ERROR", "message": "..." }`).
- **`429 Too Many Requests`:** Jika kuota gratis Groq habis/rate-limit (setelah mencoba fallback `openai/gpt-oss-20b`), mengembalikan `AI_QUOTA_EXCEEDED` dengan pesan ramah yang langsung diteruskan ke modal Laravel beserta tombol WhatsApp Pak Usman.
- **`503` / `504`:** Koneksi/API key bermasalah atau timeout ke layanan LLM.

---

## 8. Cara Menjalankan & Menghubungkan ke Laravel

```powershell
cd ai_service
python -m pip install -r requirements.txt
copy .env.example .env
# Isi GROQ_API_KEY=... di ai_service/.env

# (Opsional jika ingin melatih ulang model & menghasilkan evaluation_report.json)
python scripts/train_and_evaluate.py

# Jalankan server FastAPI
python -m uvicorn app.main:app --host 127.0.0.1 --port 8001 --reload
```

Lalu di `.env` Laravel (`TaniPost/.env`), ubah:

```env
AI_SERVICE_DRIVER=fastapi
AI_SERVICE_URL=http://127.0.0.1:8001
AI_SERVICE_CHAT_PATH=/api/chat
AI_SERVICE_TOKEN=40a72418e83695b72cc6be82ed4f147142b737fe547c099289ebb8731337fd70
```

Buka Swagger UI di `http://127.0.0.1:8001/docs` atau langsung uji lewat tombol bulat **Chatbot Solusi Hama** di aplikasi web TaniPost.

### Menjalankan Unit Test FastAPI

```powershell
cd ai_service
python -m pytest tests -v
```
