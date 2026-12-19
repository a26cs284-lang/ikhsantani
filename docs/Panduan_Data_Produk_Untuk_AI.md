# Panduan Kolom Data Produk untuk Kebutuhan AI & Pengisian DS

Dokumen ini menjadi acuan bersama tim **Fullstack**, **Data Science (DS)**, dan **Generative AI (AE)** untuk pengelolaan kolom teknis pada tabel `products`:

- `active_ingredient` (Bahan Aktif / Kandungan Produk)
- `target_pests` (Hama / Penyakit Sasaran atau Fungsi Produk)
- `product_info_source` (Sumber Referensi Resmi Pengisian oleh DS)

> [!IMPORTANT]
> IkhsanTani murni menjual produk kemasan pabrikan jadi (tidak meracik obat, tidak menetapkan dosis, dan tidak menggunakan kode lokasi rak). Oleh karena itu, kolom `usage_dosage` dan `location_bin` **dihapus total** dari aplikasi, database, maupun panduan CSV ini.

---

## 1. Mengapa Kolom Ini Dipertahankan untuk AI & Operasional?

| Kolom                     | Pemakai Utama       | Peran bagi AI & Aplikasi                                                                                                                                                                         |
| :------------------------ | :------------------ | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`active_ingredient`**   | AI Solusi & Kasir   | Membantu AI mengenali kandungan aktif kemasan pabrikan, mencegah rekomendasi dua merek berbeda dengan kandungan identik, serta mencarikan produk pengganti sejenis saat stok merek utama kosong. |
| **`target_pests`**        | AI Solusi & Katalog | Menjadi jembatan pencocokan (_retrieval_ / RAG / SQL filter) dari keluhan tanaman petani (mis. _"daun busuk"_, _"ulat grayak"_, _"patek"_) ke produk kemasan yang tersedia di toko.              |
| **`product_info_source`** | DS, AI, & Audit     | Mencatat asal rujukan resmi saat DS mengisi `active_ingredient` atau `target_pests`.                                                                                                             |

---

## 2. Desain Skema (Opsi a + Opsi c)

1. **Kedua Kolom Dibuat `nullable` (Opsi a)**
    - Data produk inti dari pemilik toko (SKU, nama, kategori, satuan, harga jual, stok) tetap bisa diimpor lewat CSV lebih dulu tanpa terblokir hanya karena detail bahan aktif atau sasaran belum lengkap.
    - `active_ingredient` bertipe `text[] nullable` di PostgreSQL/Supabase (dan dikembalikan sebagai array `string[] | null` di API JSON / model Laravel) agar komposisi bahan aktif majemuk tidak terpotong dan mudah diproses per item.
    - `target_pests` bertipe `text[] nullable` di PostgreSQL/Supabase (dan dikembalikan sebagai array `string[] | null` di API JSON / model Laravel).

2. **Gunakan `NULL`, Hindari Placeholder `"Belum diisi"` (Tolak Opsi b)**
    - Jangan mengisi string placeholder seperti `"Belum diisi"`, `"-"`, atau `"N/A"` untuk data yang belum diketahui.
    - Jika bernilai `NULL`:
        - Data pencarian/embedding AI tetap bersih dari teks sampah.
        - Barang non-kimia (seperti alat semprot/perlengkapan) wajar dibiarkan `NULL` permanen.
        - Untuk cara pakai maupun takaran, AI diarahkan agar **selalu merujuk petani membaca label kemasan pabrikan atau berdiskusi langsung dengan Pak Usman**, bukan mengarang atau menghitung takaran campuran.

---

## 3. Penjelasan Pencatatan Sumber Resmi oleh DS (`product_info_source` — Opsi c)

Karena pemilik toko hanya menjual kemasan pabrikan, pengisian `active_ingredient` dan `target_pests` dibantu oleh **tim DS secara bertahap** (dimulai dari produk yang paling sering dicari/dibeli).

### Contoh Isi `product_info_source` di CSV

| Kondisi Produk                               | `active_ingredient` / `target_pests` | `product_info_source`                                   |
| :------------------------------------------- | :----------------------------------- | :------------------------------------------------------ |
| Sudah dilengkapi DS dari kemasan fisik       | Terisi sesuai label kemasan          | `Label Kemasan Resmi Bayer (Antracol 70 WP)`            |
| Sudah dilengkapi DS dari portal resmi        | Terisi sesuai data registrasi        | `Sistem Informasi Pestisida Kementan (RI.010201197441)` |
| Sudah dilengkapi DS dari brosur/web pabrikan | Terisi sesuai katalog resmi          | `Katalog Produk Syngenta Indonesia (syngenta.co.id)`    |
| Belum sempat dilengkapi DS / produk alat     | `NULL` (kosong di CSV)               | `NULL` (kosong di CSV)                                  |

### Manfaat `product_info_source` bagi Tim AI & Toko

1. **Audit & Verifikasi**: Jika di kemudian hari ada koreksi kandungan atau fungsi produk, tim tahu persis sumber rujukan awal yang dipakai DS tanpa mencari file Excel terpisah.
2. **Kualitas Jawaban AI**: Pipeline AI dapat membedakan produk yang datanya sudah terverifikasi sumber resmi (`product_info_source IS NOT NULL`) vs produk yang baru memiliki nama & harga (`NULL`).
3. **Tidak Mengotori Data Produk**: Sumber tersimpan terpisah di kolom sendiri sehingga kolom `active_ingredient` dan `target_pests` tetap ringkas dan mudah dicari.

---

## 4. Alur Kerja Bertahap (Fullstack, DS, & AI)

1. **Tahap 1 — Import Awal**: Seluruh daftar barang dari toko masuk ke tabel `products`. Produk yang belum punya detail teknis tetap aman masuk dengan nilai `NULL`.
2. **Tahap 2 — Pengisian Prioritas oleh DS**: DS melengkapi `active_ingredient`, `target_pests`, dan `product_info_source` mulai dari produk terlaris/_fast-moving_ (misal 20–50 produk utama).
3. **Tahap 3 — Konsumsi Data oleh Tim AI**:
    - Gunakan `products` untuk pencocokan produk kemasan jadi dengan kendala tanaman petani.
    - Jangan menampilkan atau mengarang instruksi dosis/takaran/racikan; arahkan petani mengikuti aturan pakai pada kemasan produk asli.
