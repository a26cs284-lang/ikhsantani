# Panduan Struktur CSV & Impor Data — IkhsanTani

Dokumen ini merupakan acuan final bagi tim **Data Science (DS)** dan **Fullstack** setelah seluruh penyesuaian skema diterapkan pada migrasi `2026_12_01_000001_update_schema_for_ds_csv_import.php`, `2026_12_01_000002_drop_usage_dosage_from_products_table.php`, `2026_12_01_000003_drop_location_bin_from_products_table.php`, dan `2026_12_01_000004_drop_dummy_flags_from_tables.php`.

---

## 1. Aturan Format Umum CSV

- Encoding: **UTF-8** (dengan atau tanpa BOM), pemisah koma `,`, kutip `"` untuk teks yang berisi koma/baris baru.
- **Nilai Kosong (`NULL`)**: Kosongkan sel (`""`) atau tulis `NULL` untuk kolom yang boleh `NULL`. **Jangan** isi `"Belum diisi"` atau `0` pada data yang tidak diketahui.
- **Nominal Rupiah & Stok**: Bilangan bulat murni tanpa `"Rp"`, titik, koma ribuan, atau desimal (contoh: `48000`, bukan `48.000`).
- **Boolean**: Gunakan `true` / `false` (atau `1` / `0`).
- **Tanggal & Waktu (WIB / `Asia/Jakarta`)**:
    - Kolom `date`: `YYYY-MM-DD` (mis. `2026-11-30`)
    - Kolom `datetime` / `timestamp`: `YYYY-MM-DD HH:MM:SS` (mis. `2026-11-30 14:20:00`). `created_at` dan `updated_at` boleh dikosongkan (otomatis diisi waktu impor).
- **Kategori Produk & Jenis Masalah**: Tidak memakai Enum kaku (`string` bebas), namun **penulisan huruf besar/kecil dan spasi wajib konsisten** agar tab filter UI tidak terduplikasi (misal selalu `Fungisida`, tidak dicampur `fungisida`).

---

## 2. Daftar File CSV (Sesuai Urutan Impor FK)

### 1. `users.csv` _(opsional bila memakai user hasil seeder)_

- Kolom: `id`, `name`, `email` _(UNIQUE)_, `email_verified_at` _(nullable)_, `password`, `remember_token` _(nullable)_, `created_at`, `updated_at`

### 2. `store_settings.csv` _(opsional)_

- Kolom: `id`, `name`, `owner_name`, `phone`, `email` _(nullable)_, `address`, `business_hours`, `created_at`, `updated_at`

### 3. `products.csv`

| Kolom                     | Tipe      | Boleh Kosong (`NULL`)?  | Keterangan                                                                                                                                 |
| :------------------------ | :-------- | :---------------------- | :----------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                      | integer   | Tidak (atau auto)       | Primary key yang dirujuk tabel lain                                                                                                        |
| `sku`                     | string    | **Tidak (UNIQUE)**      | Kode SKU unik                                                                                                                              |
| `name`                    | string    | Tidak                   | Nama produk                                                                                                                                |
| `category`                | string    | Tidak                   | Teks bebas yang konsisten (mis. `Fungisida`, `Insektisida`, `Herbisida`, `Pupuk Kimia / NPK`, `Pupuk Daun & Mikro`, `ZPT & Perekat`, dll.) |
| `unit`                    | string    | Tidak                   | Kemasan/satuan (mis. `Bungkus 500 gr`, `Botol 100 ml`)                                                                                     |
| `cost_price`              | integer   | **Ya (`NULL`)**         | Harga modal (biarkan `NULL` jika belum tahu sama sekali)                                                                                   |
| `selling_price`           | integer   | Tidak                   | Harga jual resmi                                                                                                                           |
| `stock`                   | integer   | Tidak (default `0`)     | Stok saat ini                                                                                                                              |
| `min_stock`               | integer   | Tidak (default `0`)     | Batas minimum peringatan stok                                                                                                              |
| `active_ingredient`       | text      | **Ya (`NULL`)**         | Bahan aktif dari label kemasan                                                                                                             |
| `target_pests`            | text      | **Ya (`NULL`)**         | Sasaran hama/penyakit/kegunaan                                                                                                             |
| `product_info_source`     | text      | **Ya (`NULL`)**         | Sumber resmi pengisian info produk oleh DS                                                                                                 |
| `last_updated_at`         | date      | **Ya (`NULL`)**         | `YYYY-MM-DD`                                                                                                                               |
| `is_cost_price_estimated` | boolean   | Tidak (default `false`) | `true` jika `cost_price` masih estimasi                                                                                                    |
| `deleted_at`              | timestamp | **Ya (`NULL`)**         | Soft delete                                                                                                                                |

### 4. `transactions.csv`

- Kolom wajib: `id`, `invoice_number` _(UNIQUE)_, `transaction_date` (`YYYY-MM-DD HH:MM:SS`), `cashier_name`, `customer_name`, `total_amount`, `payment_method` (**wajib salah satu dari:** `cash` | `debt` | `transfer`), `amount_paid`, `debt_amount`.
- Kolom nullable: `user_id` _(FK -> users.id)_, `customer_phone`, `customer_village`, `due_date`, `notes`, `created_at`, `updated_at`.
- Catatan konvensi: untuk tunai (`cash`), `amount_paid` boleh menyimpan uang diterima (termasuk kembalian); `debt_amount = 0`.

### 5. `transaction_items.csv`

- Kolom wajib: `id`, `transaction_id` _(FK -> transactions.id)_, `product_sku`, `product_name`, `category`, `unit`, `unit_price`, `is_cost_price_estimated` (`true`/`false`), `quantity`, `subtotal` (`unit_price * quantity`).
- Kolom nullable: `product_id` _(FK -> products.id)_, `cost_price`, `created_at`, `updated_at`.

### 6. `debts.csv`

- Kolom wajib: `id`, `invoice_number`, `debt_date` (`YYYY-MM-DD`), `customer_name`, `total_amount`, `paid_amount`, `remaining_amount` (`total_amount - paid_amount`), `status` (**wajib salah satu dari:** `unpaid` | `partial` | `paid`).
- Kolom nullable: `transaction_id` _(FK -> transactions.id)_, `customer_phone`, `customer_village`, `crop_type`, `due_date`, `notes`, `created_at`, `updated_at`.

### 7. `debt_payments.csv`

- Kolom wajib: `id`, `debt_id` _(FK -> debts.id)_, `payment_date` (`YYYY-MM-DD`), `amount`, `payment_method` (**wajib salah satu dari:** `cash` | `transfer`).
- Kolom nullable: `note`, `recorded_by` _(FK -> users.id)_, `created_at`, `updated_at`.

### 8. `crop_advisories.csv` _(Disiapkan tim DS/AI sebagai Knowledge Base & Training Data Solusi Hama)_

- Kolom wajib: `id`, `crop_name`, `problem_name`, `problem_type` _(string konsisten, mis. `Hama`, `Penyakit Jamur`, `Penyakit Bakteri`, `Defisiensi Hara`, `Gulma`)_, `symptoms`, `preventive_advice`.
- Kolom nullable: `source_name`, `source_url`, `created_at`, `updated_at`.
- **Aturan isi**:
    - Ambil dari sumber publik kredibel (mis. Balitsa/Litbang Kementan, Cybex Kementan, atau literatur resmi) dan cantumkan di `source_name` / `source_url`.
    - Kolom `preventive_advice` fokus ke **pencegahan/penanganan kultur teknis dan kategori bahan aktif secara umum**, **tanpa mencantumkan dosis atau takaran racikan** (aturan pemakaian merujuk ke kemasan pabrik asli).
    - Halaman web `/advisories` bersifat _read-only_ bagi toko. Data sebelumnya dihapus otomatis saat impor menggunakan flag `--fresh`.

### 9. `crop_advisory_product.csv`

- Kolom wajib: `id`, `crop_advisory_id` _(FK -> crop_advisories.id)_, `product_id` _(FK -> products.id)_, `sort_order` (default `0`).
- Kombinasi `(crop_advisory_id, product_id)` harus **unik**.
- Disusun oleh tim DS/AI setelah daftar `products.csv` final tersedia (jika ada kendala tanaman yang belum dipetakan ke produk toko, `crop_advisories.csv` tetap bisa diimpor lebih dulu).

---

## 3. Cara Menjalankan Impor ke Database (Laravel + Supabase PostgreSQL)

1. Jalankan migrasi terlebih dahulu:
    ```bash
    php artisan migrate
    ```
2. Letakkan seluruh file `.csv` dalam satu folder (mis. `storage/app/private/import_csv/`), lalu jalankan:
    ```bash
    php artisan app:import-csv storage/app/private/import_csv --fresh
    ```
    _(Hapus flag `--fresh` jika hanya ingin menambah/memperbarui baris berdasarkan `id` tanpa menghapus data yang sudah ada.)_
3. Command akan otomatis:
    - Memvalidasi nama kolom, tipe integer/boolean, dan enum sistem (`payment_method`, `status`),
    - Mengonversi sel kosong menjadi `NULL`,
    - Menjalankan seluruh proses di dalam transaksi DB (bila ada 1 baris error, seluruh impor dibatalkan bersih),
    - Me-reset auto-increment sequence PostgreSQL (`setval`) pada semua tabel yang diimpor.
