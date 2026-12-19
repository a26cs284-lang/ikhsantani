# Dashboard Ikhsan Tani (DS)
Jalankan:
    python -m pip install -r requirements.txt
    python -m streamlit run app.py
Menu kiri: Penjualan, Stok, Piutang (Bon). Tombol "Unggah data ..." di kanan atas tiap halaman.
Penjualan : tren omzet harian/mingguan/bulanan, produk & kategori paling laku/menguntungkan, perbandingan antarperiode
            (filter tanggal + kategori berlaku untuk semuanya).
Piutang   : pelanggan dengan bon terbesar, umur keterlambatan, kebiasaan terlambat bayar (butuh debt_payments.csv).
Data di folder data/ adalah data simulasi.
