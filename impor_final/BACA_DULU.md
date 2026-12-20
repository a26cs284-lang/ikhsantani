# Paket impor final (DS)

Urutan impor (urutan penting karena relasi antartabel):

1. products
2. crop_advisories
3. crop_advisory_product
4. transactions
5. transaction_items
6. debts
7. debt_payments
8. Jalankan atur_ulang_id.sql

Syarat sebelum impor:

- FS sudah menghapus semua data contoh.
- Kolom bertipe array (text[]): products.active_ingredient, products.target_pests,
  crop_advisories.source_name, crop_advisories.source_url.
  Isinya memakai format array Postgres, contoh: {"link1","link2"}. Sel kosong = NULL.
- Kolom created_at/updated_at/last_updated_at/deleted_at dikosongkan (dibiarkan default DB).
- Stok, min_stock, dan cost_price pada products adalah SIMULASI/ESTIMASI; nanti diganti data asli.
- Transaksi, piutang, dan pembayaran bon adalah data simulasi.
