-- Jalankan di Supabase SQL Editor SETELAH semua CSV selesai diimpor.
-- Menyamakan urutan id otomatis dengan id terbesar yang sudah ada.
select setval(pg_get_serial_sequence('products','id'),                (select max(id) from products));
select setval(pg_get_serial_sequence('crop_advisories','id'),         (select max(id) from crop_advisories));
select setval(pg_get_serial_sequence('crop_advisory_product','id'),   (select max(id) from crop_advisory_product));
select setval(pg_get_serial_sequence('transactions','id'),            (select max(id) from transactions));
select setval(pg_get_serial_sequence('transaction_items','id'),       (select max(id) from transaction_items));
select setval(pg_get_serial_sequence('debts','id'),                   (select max(id) from debts));
select setval(pg_get_serial_sequence('debt_payments','id'),           (select max(id) from debt_payments));
-- Kalau nama tabel/sequence berbeda, sesuaikan dengan skema FS.
