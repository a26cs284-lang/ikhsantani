# Proses Data Science · Toko Obat Tanaman Ikhsan Tani

Urutan menjalankan / mendemokan (tiap notebook sudah berisi hasil, tinggal dibuka):

| #   | Notebook                                   | Menjawab                                                                                                                           |
| --- | ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `01_pembersihan_data_produk.ipynb`         | Dari katalog Pak Usman jadi tabel `products`: profiling, pembersihan, pengayaan bahan aktif, estimasi modal, format array Postgres |
| 2   | `02_data_simulasi_dan_validasi.ipynb`      | Data simulasi (stok, transaksi, bon) + 20 pemeriksaan konsistensi + profil data                                                    |
| 3   | `03_data_untuk_ai_dan_uji_kemiripan.ipynb` | Data untuk rekomendasi: masalah, pemetaan produk, cakupan stok, uji TF-IDF                                                         |
| 4   | `04_analisis_penjualan_dan_piutang.ipynb`  | 4 pertanyaan bisnis, langkah demi langkah → rumus yang dipakai dashboard                                                           |
| 5   | `dashboard_ikhsan/`                        | Dashboard Streamlit: `streamlit run app.py`                                                                                        |

Versi `.html` = salinan notebook yang bisa dibuka di browser tanpa Jupyter.

## Menjalankan ulang

```
pip install -r requirements.txt
jupyter lab        # buka notebook, Run All (jalankan dari folder ini)
```

Folder `data/`: `asli/` (katalog, sumber resmi), `simulasi/` (data buatan), `usman/` (daftar kandungan), `hasil_impor/` (paket yang dikirim ke FS).
`hasil/products_bersih.csv` dibuat oleh notebook 01 dan identik dengan paket impor.

**Data simulasi/estimasi:** stok, transaksi, bon, pelunasan, keluhan uji, dan harga modal. Bukan data toko sebenarnya.
