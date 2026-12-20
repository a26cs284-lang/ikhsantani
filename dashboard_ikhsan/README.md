# Dashboard Ikhsan Tani (Streamlit)

Dashboard analitik Penjualan, Stok, dan Piutang (Bon) untuk IkhsanTani Cikajang.

## Instalasi & Menjalankan

```bash
python -m pip install -r requirements.txt
python -m streamlit run app.py
```

## Menghubungkan ke API Live TaniPost (Direkomendasikan)

1. Di root Laravel `TaniPost/.env`, isi token rahasia (dan opsional URL dashboard agar muncul tombol **Analitik** di aplikasi web):
    ```env
    ANALYTICS_API_TOKEN=token-rahasia-panjang-anda
    ANALYTICS_DASHBOARD_URL=http://localhost:8501
    ```
2. Salin `.streamlit/secrets.toml.example` menjadi `.streamlit/secrets.toml` dan sesuaikan:
    ```toml
    TANIPOST_API_URL = "http://localhost:8000"
    TANIPOST_API_TOKEN = "token-rahasia-panjang-anda"
    # DASHBOARD_PASSWORD = "password-opsional-untuk-akses-dashboard"
    ```
3. Jalankan Laravel (`php artisan serve` atau Laravel Herd) dan Streamlit. Dashboard akan menarik snapshot live dari `GET /api/analytics/snapshot` (di-cache 5 menit, bisa disegarkan kapan saja dari tombol **Muat Ulang Data** di sidebar).

## Mode Fallback / Upload CSV

Jika konfigurasi API belum diisi atau server sedang offline, dashboard otomatis memakai data simulasi di folder `data/` dan tetap menyediakan tombol **Unggah data** di kanan atas tiap halaman (kompatibel langsung dengan `products.csv`, `transactions.csv`, `transaction_items.csv`, `debts.csv`, `debt_payments.csv`).
