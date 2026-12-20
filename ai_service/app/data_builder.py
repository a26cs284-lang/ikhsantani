"""Dataset loader and curated training dataset generator grounded in DS data."""

from __future__ import annotations

import csv
import shutil
from pathlib import Path
import pandas as pd

from .config import REPO_ROOT, Settings


def ensure_ds_datasets(settings: Settings) -> dict[str, Path]:
    """Ensure local DS CSV files exist inside ai_service/data for standalone portability."""
    settings.data_dir.mkdir(parents=True, exist_ok=True)

    sources = {
        "products": REPO_ROOT / "impor_final" / "products.csv",
        "advisories": REPO_ROOT / "impor_final" / "crop_advisories.csv",
        "advisory_product": REPO_ROOT / "impor_final" / "crop_advisory_product.csv",
        "keluhan_uji": REPO_ROOT / "Proses_DS_Ikhsan_Tani" / "data" / "simulasi" / "keluhan_petani_uji.csv",
    }

    targets: dict[str, Path] = {}
    for key, src_path in sources.items():
        dst_path = settings.data_dir / src_path.name
        if src_path.exists() and (not dst_path.exists() or src_path.stat().st_mtime > dst_path.stat().st_mtime):
            shutil.copy2(src_path, dst_path)
        if not dst_path.exists():
            raise FileNotFoundError(f"Required DS dataset not found: {src_path} or {dst_path}")
        targets[key] = dst_path

    return targets


def build_intent_dataset(settings: Settings) -> Path:
    """Build 5-class Indonesian agricultural store intent dataset grounded in DS keluhan_petani_uji.csv."""
    paths = ensure_ds_datasets(settings)
    keluhan_df = pd.read_csv(paths["keluhan_uji"])

    rows: list[dict[str, str]] = []
    # 1. konsultasi_hama: taken from genuine DS keluhan_petani_uji.csv (natural dominant class -> imbalance)
    for _, row in keluhan_df.iterrows():
        text = str(row.get("kalimat_keluhan", "")).strip()
        if text:
            rows.append({"text": text, "intent": "konsultasi_hama", "source": "ds_keluhan_petani_uji"})

    # 2. tanya_produk: asking product recommendations, active ingredients, or usage/dosage guidance
    tanya_produk_samples = [
        "Fungisida yang ampuh buat busuk daun apa ya?",
        "Ada obat buat ulat grayak merk apa yang bagus?",
        "Bahan aktif Antracol 70 WP itu apa ya kak?",
        "Minta rekomendasi insektisida kontak untuk kutu kebul",
        "Kalau Amistartop kegunaannya untuk penyakit apa aja?",
        "Bedanya Curacron sama Endure 120 SC apa ya?",
        "Punya herbisida untuk gulma berdaun sempit di kebun?",
        "Obat patek cabai yang kemasan pabrikan di toko ada apa?",
        "Cara pakai dan takaran Daconil 75WP ikut aturan mana ya?",
        "Berapa dosis campuran per tangki untuk semprot fungisida?",
        "Pupuk NPK yang cocok untuk fase generatif tomat apa?",
        "ZPT pembesar umbi kentang di toko mereknya apa?",
        "Apakah ada perekat perata pestisida biar tidak luntur hujan?",
        "Rekomendasi fungisida sistemik buat bercak ungu bawang merah",
        "Kalau merk yang bahan aktifnya propineb ada apa aja?",
        "Obat untuk lalat buah dan trips pada tanaman cabai",
        "Boleh minta rekomendasi obat penggerek umbi kentang?",
        "Apakah produk Demetromorf cocok untuk embun bulu?",
        "Pupuk daun dan kalsium untuk mencegah rontok bunga cabai",
        "Fungisida yang aman buat tanaman tomat muda umur 2 minggu",
        "Apa kegunaan bahan aktif profenofos pada tanaman sayuran?",
        "Punya obat nematoda atau puru akar untuk wortel?",
        "Tolong carikan obat yang kemasannya asli pabrikan untuk layu",
        "Lebih efektif mana antara simoksanil dan klorotalonil buat hawar?",
        "Ada obat alternatif selain Antracol kalau mau ganti bahan aktif?",
        "Rekomendasi racun tikus atau ulat tanah untuk tanaman kubis muda",
        "Produk yang mengandung spinetoram untuk ulat krop kubis ada?",
        "Takaran ml per liter air untuk semprot insektisida gimana ya?",
        "Obat bercak daun cercospora pada wortel sebaiknya pakai apa?",
        "Bisa bantu cek produk berbahan aktif azoksistrobin di toko?",
        "Apa fungsi dari ZPT Atonik untuk bibit sayuran?",
        "Kalau gulma rumput liar di pematang pakai herbisida apa?",
        "Ada insektisida sistemik untuk kutu daun cabai?",
        "Rekomendasi obat hawar daun kentang saat musim hujan",
        "Kandungan bahan aktif Equation Pro itu apa saja?",
        "Apakah Callicron 500 EC bisa untuk mengendalikan ulat?",
    ]
    for text in tanya_produk_samples:
        rows.append({"text": text, "intent": "tanya_produk", "source": "ikhsantani_curated"})

    # 3. cek_stok_harga: checking live price, unit packaging, or store stock availability
    cek_stok_harga_samples = [
        "Harga Antracol 70 WP kemasan 250 gram berapa sekarang?",
        "Stok Amistartop 325 SC di toko masih ada berapa?",
        "Daconil 75WP masih ready stok hari ini?",
        "Berapa harga jual Admil 160 SL satu botolnya?",
        "Apakah Endure 120 SC ukuran 100 ml lagi kosong atau ada?",
        "Cek harga pupuk NPK Mutiara per sak dong kak",
        "Sprayer manual 16 liter stoknya tinggal berapa unit?",
        "Callicron 500 EC harga ecerannya berapa rupiah?",
        "Equation Pro masih tersedia di toko IkhsanTani?",
        "Stok perekat dan ZPT Atonik masih aman buat beli 5 botol?",
        "Berapa harga Agil 100 EC kemasan seperempat liter?",
        "Mau cek ketersediaan Curacron sama harganya berapa",
        "Produk fungisida yang ready stok di bawah 100 ribu ada apa?",
        "Apakah stok Alget 75 WP masih ada atau sudah habis?",
        "Harga Bigger pembesar umbi di toko berapa ya?",
        "Cek stok hari ini untuk obat patek cabai yang siap beli",
        "Masih ada stok Demetromorf di etalase toko?",
        "Berapa harga kemasan paling kecil untuk fungisida Antracol?",
        "Kalau mau ambil 10 bungkus Daconil stoknya mencukupi?",
        "Daftar harga insektisida ulat kubis yang ready di kasir",
        "Stok Callicron masih berapa botol lagi ya pak?",
        "Harga Cheetah 490 SL di IkhsanTani berapa?",
        "Apakah barang ABSA lagi tersedia di toko?",
        "Cek harga dan ukuran kemasan Bion di toko",
        "Masih ada stok herbisida untuk gulma rumput?",
        "Berapa rupiah harga jual satu botol Compidor cair?",
        "Stok obat layu dan fungisida ready semua hari ini?",
        "Bisa cek stok Endure sebelum saya ke toko?",
    ]
    for text in cek_stok_harga_samples:
        rows.append({"text": text, "intent": "cek_stok_harga", "source": "ikhsantani_curated"})

    # 4. keluhan: store service complaints, transaction/bon issues, damaged packaging, direct owner escalation
    keluhan_samples = [
        "Kemasan obat yang saya beli kemarin bocor waktu dibuka di rumah",
        "Pesanan pupuk saya salah kirim ukuran, harusnya 5 kg malah dikasih 1 kg",
        "Saya mau komplain nota bon utang saya salah hitung totalnya",
        "Botol pestisida yang saya terima segelnya rusak dan tumpah",
        "Pelayanan di kasir tadi keliru input jumlah barang di struk belanja",
        "Barang yang dibeli kemarin tanggal kedaluwarsanya sudah lewat",
        "Saya sudah semprot sesuai label tapi gagal panen, mau bicara sama Pak Usman",
        "Mau ajukan keluhan soal kualitas kemasan pupuk yang menggumpal keras",
        "Kenapa bon tagihan saya tercatat belum lunas padahal sudah transfer?",
        "Kasir salah kasih merek obat waktu saya titip beli lewat ojek",
        "Produk yang dikirim tidak sesuai dengan pesanan di nota",
        "Saya kecewa kemasan dus penyok dan tutup botolnya pecah",
        "Mau komplain harga di nota beda dengan harga yang disebut sebelumnya",
        "Tolong hubungkan saya dengan pemilik toko Pak Usman ada masalah transaksi",
        "Kemasan fungisida sobek di bagian bawah saat saya bawa pulang",
        "Ada kesalahan pencatatan cicilan utang di buku bon saya",
        "Saya minta tukar barang karena segel pabriknya terbuka",
        "Tanaman tetap parah dan saya butuh konsultasi langsung sama Pak Usman",
        "Kenapa stok yang dibilang ada ternyata pas sampai toko kosong?",
        "Struk belanja saya kemarin dobel tercatat dua kali di kasir",
        "Mau lapor barang rusak akibat pengiriman ke kebun",
        "Saya kurang puas karena pesanan belum disiapkan padahal sudah janji",
    ]
    for text in keluhan_samples:
        rows.append({"text": text, "intent": "keluhan", "source": "ikhsantani_curated"})

    # 5. out_of_scope: non-agricultural, off-topic, general trivia, coding, politics, finance outside store
    out_of_scope_samples = [
        "Siapa presiden Indonesia sekarang?",
        "Tolong buatkan kode Python untuk sorting array cepat",
        "Resep nasi goreng kampung yang enak dan pedas apa?",
        "Berapa skor pertandingan bola semalam?",
        "Ramalan cuaca Jakarta besok hujan atau cerah?",
        "Bagaimana cara install Windows 11 di laptop baru?",
        "Ceritakan sejarah berdirinya kerajaan Majapahit",
        "Harga bitcoin dan saham BBCA hari ini naik atau turun?",
        "Tolong terjemahkan paragraf bahasa Inggris ini ke Jepang",
        "Rekomendasi tempat wisata pantai paling bagus di Bali",
        "Cara mengatasi sakit gigi berlubang secara alami apa?",
        "Jelaskan rumus fisika hukum Newton kedua dong",
        "Kapan jadwal film bioskop malam ini di Bandung?",
        "Buatkan puisi romantis untuk ulang tahun pacar",
        "Bagaimana cara daftar BPJS kesehatan secara online?",
        "Kenapa motor matic saya bunyi berisik di bagian CVT?",
        "Rekomendasi laptop gaming murah di bawah 10 juta",
        "Siapa pemenang piala dunia sepak bola tahun lalu?",
        "Tolong hitungkan cicilan KPR rumah selama 15 tahun",
        "Apakah bumi itu bulat atau datar menurut sains?",
        "Bagaimana cara memasak rendang daging sapi empuk?",
        "Carikan lowongan kerja admin perkantoran di Jakarta",
        "Lagu pop Indonesia yang lagi viral minggu ini apa?",
        "Bagaimana cara memperbaiki layar HP yang retak?",
        "Berapa jarak dari bumi ke bulan dalam kilometer?",
        "Tolong buatkan surat lamaran kerja untuk posisi akuntan",
    ]
    for text in out_of_scope_samples:
        rows.append({"text": text, "intent": "out_of_scope", "source": "ikhsantani_curated"})

    out_path = settings.data_dir / "intent_dataset.csv"
    with out_path.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, fieldnames=["text", "intent", "source"])
        writer.writeheader()
        writer.writerows(rows)

    return out_path


def build_sentiment_dataset(settings: Settings) -> Path:
    """Build 2-class (positif/negatif) customer feedback dataset for IkhsanTani."""
    settings.data_dir.mkdir(parents=True, exist_ok=True)

    reviews: list[tuple[str, str]] = [
        # Positif (40)
        ("Obat hawar daun yang disarankan Pak Usman sangat ampuh, kentang cepat pulih.", "positif"),
        ("Pelayanan di toko IkhsanTani ramah dan cepat saat melayani di kasir.", "positif"),
        ("Produk kemasan pabrikan asli, segel utuh dan tanggal kedaluwarsa masih panjang.", "positif"),
        ("Harga pupuk dan fungisida di sini bersaing dan transparan di nota.", "positif"),
        ("Stok obat tanaman lengkap, nggak perlu jauh-jauh ke kota lagi.", "positif"),
        ("Setelah pakai Antracol sesuai petunjuk kemasan, bercak daun tomat berkurang drastis.", "positif"),
        ("Sistem bon tempo sangat membantu petani saat menunggu masa panen.", "positif"),
        ("Penjelasan tentang bahan aktif sangat membantu supaya nggak beli obat dobel.", "positif"),
        ("Kasirnya teliti dan struk belanja jelas bisa dikirim lewat WhatsApp.", "positif"),
        ("Insektisida untuk ulat grayak manjur sekali, kubis terselamatkan.", "positif"),
        ("Toko buka dari pagi jam setengah tujuh, sangat memudahkan sebelum ke kebun.", "positif"),
        ("Kualitas benih dan ZPT di IkhsanTani memuaskan, pertumbuhan tanaman subur.", "positif"),
        ("Pelayanan konsultasi hama cepat tanggap dan solusinya tepat sasaran.", "positif"),
        ("Herbisida yang direkomendasikan bersih membasmi rumput liar di pematang.", "positif"),
        ("Belanja pupuk NPK di sini stoknya selalu aman dan pelayanannya sopan.", "positif"),
        ("Barang rapi, tidak ada kemasan yang rusak atau bocor saat diterima.", "positif"),
        ("Sangat terbantu dengan rekomendasi pengganti saat merek biasa lagi kosong.", "positif"),
        ("Harga jujur dan catatan cicilan utang tercatat rapi tanpa selisih.", "positif"),
        ("Sprayer yang dibeli kualitasnya kokoh dan langsung bisa dipakai di lahan.", "positif"),
        ("Terima kasih IkhsanTani, cabai saya bebas patek setelah perawatan teratur.", "positif"),
        ("Karyawan toko cekatan membantu mencarikan obat kutu kebul untuk tomat.", "positif"),
        ("Pelayanan memuaskan, semua produk resmi terdaftar dan kemasannya ori.", "positif"),
        ("Pencatatan transaksi di kasir cepat tidak perlu antre lama.", "positif"),
        ("Senang belanja di sini karena diarahkan baca label kemasan dengan benar.", "positif"),
        ("Produk Daconil 75WP tersedia lengkap dan harganya wajar untuk petani.", "positif"),
        ("Sangat puas dengan respon cepat toko saat tanya stok lewat chatbot.", "positif"),
        ("Pupuk cair dan perekatnya bagus, semprotan menempel rata walau gerimis.", "positif"),
        ("Rekomendasi pengendalian thrips bawang merah cocok dengan kondisi kebun.", "positif"),
        ("Pak Usman selalu sabar menjelaskan gejala penyakit tanaman ke petani.", "positif"),
        ("Bon nota sangat jelas rincian item dan sisa pembayarannya.", "positif"),
        ("Toko pertanian paling lengkap di sekitar Cikajang, sangat direkomendasikan.", "positif"),
        ("Fungisida sistemik yang disarankan terbukti menghentikan busuk daun.", "positif"),
        ("Harga terjangkau dan kualitas barang terjamin keasliannya.", "positif"),
        ("Belanja keperluan kebun selalu lancar dan stoknya selalu diperbarui.", "positif"),
        ("Pembayaran transfer maupun tunai diproses cepat tanpa kendala.", "positif"),
        ("Obat ulat krop kubis bekerja baik, daun baru tumbuh sehat kembali.", "positif"),
        ("Sangat membantu bagi petani pemula yang bingung membedakan penyakit jamur.", "positif"),
        ("Tempat langganan beli pupuk dan pestisida sejak lama, selalu memuaskan.", "positif"),
        ("Kemasan tersegel rapi dan informasi produknya sangat jelas.", "positif"),
        ("Mantap, keluhan daun keriting cabai teratasi dengan produk dari toko ini.", "positif"),
        ("Pelayanan di toko cepat tanggap, barang sesuai pesanan dan segel masih utuh.", "positif"),
        ("Obat kutu kebul yang direkomendasikan manjur dan harganya masih terjangkau.", "positif"),
        ("Stok fungisida dan pupuk lengkap tersedia rapi di toko IkhsanTani.", "positif"),
        ("Terima kasih Pak Usman, arahan label kemasannya jelas dan mudah diikuti.", "positif"),
        ("Kualitas pestisida pabrikan terjamin asli, hasil panen tomat jadi bagus.", "positif"),
        ("Sangat puas belanja di sini karena stok selalu tersedia dan kasir ramah.", "positif"),
        ("Pupuk NPK yang saya beli bersih, tidak menggumpal, dan harganya pas.", "positif"),
        ("Bon transaksi tercatat rapi dan pengembalian uang di kasir cepat.", "positif"),
        ("Produk pengganti saat merek utama kosong ternyata sama ampuhnya untuk hama.", "positif"),
        ("Toko buka pagi membantu petani menyiapkan obat sebelum menyemprot lahan.", "positif"),
        ("Semua produk yang dibeli punya kemasan utuh dan tanggal kedaluwarsa jauh.", "positif"),
        ("Pelayanan sangat ramah, sabar menjelaskan beda bahan aktif antar produk.", "positif"),
        ("Harga pupuk dan obat tanaman di sini lebih bersahabat dibanding toko lain.", "positif"),
        ("Pengecekan stok lewat chatbot cepat dan sesuai kondisi barang di toko.", "positif"),
        ("Herbisida rumput liar bekerja cepat, lahan kembali bersih dalam beberapa hari.", "positif"),
        ("Kualitas alat semprot bagus, tidak bocor, dan nyaman dipakai di kebun.", "positif"),
        ("Kasir teliti mengecek daftar belanjaan sehingga tidak ada barang tertinggal.", "positif"),
        ("Sangat direkomendasikan untuk petani sekitar Cikajang karena barangnya lengkap.", "positif"),
        ("Obat patek dan bercak daun efektif melindungi cabai selama musim hujan.", "positif"),
        ("Pengiriman ke kebun cepat dan semua item pesanan tiba dalam kondisi baik.", "positif"),
        # Negatif (60)
        ("Kecewa, stok obat yang dicari sedang kosong padahal sudah jauh datang ke toko.", "negatif"),
        ("Kemasan botol fungisida bocor dan labelnya basah saat sampai rumah.", "negatif"),
        ("Antrean di kasir terlalu lama saat pagi hari ramai petani.", "negatif"),
        ("Harga pupuk naik cukup mahal dibanding minggu kemarin tanpa info.", "negatif"),
        ("Salah dikasih ukuran kemasan saat titip beli, merepotkan harus tukar lagi.", "negatif"),
        ("Tanggal kedaluwarsa pada kemasan tinggal beberapa minggu lagi.", "negatif"),
        ("Catatan sisa bon utang sempat keliru hitung sehingga harus dicek ulang.", "negatif"),
        ("Obat kutu daun yang merek alternatif kurang cocok untuk serangan berat.", "negatif"),
        ("Pelayanan agak lambat saat toko ramai di akhir pekan.", "negatif"),
        ("Beberapa produk baru belum ada keterangan bahan aktif di label rak.", "negatif"),
        ("Barang pesanan belum disiapkan padahal sudah konfirmasi sejak pagi.", "negatif"),
        ("Kemasan pupuk plastik agak sobek di bagian sudut saat diangkut.", "negatif"),
        ("Tutup botol perekat kurang rapat jadi sedikit rembes di kantong belanja.", "negatif"),
        ("Kurang puas karena merek fungisida andalan sering habis stoknya.", "negatif"),
        ("Struk nota sempat tercetak ganda untuk satu item belanjaan.", "negatif"),
        ("Penjelasan cara pemakaian kurang rinci untuk petani yang baru coba produk baru.", "negatif"),
        ("Harga eceran terasa agak tinggi dibanding toko sebelah untuk barang sama.", "negatif"),
        ("Stok herbisida ukuran kecil tidak tersedia, terpaksa beli ukuran besar.", "negatif"),
        ("Respon WhatsApp agak lama saat tanya ketersediaan barang siang hari.", "negatif"),
        ("Produk alat semprot bagian selangnya kurang kencang saat dicoba.", "negatif"),
        ("Kemasan dus agak penyok karena tertumpuk barang berat.", "negatif"),
        ("Kecewa barang yang dipesan tidak sesuai dengan yang dikirim kurir.", "negatif"),
        ("Label petunjuk pada kemasan sebagian terkelupas dan sulit dibaca.", "negatif"),
        ("Stok pupuk bersubsidi atau NPK favorit cepat sekali habis.", "negatif"),
        ("Kasir sempat salah memasukkan nama pembeli di catatan bon tempo.", "negatif"),
        ("Pupuk granul agak menggumpal karena penyimpanan lembap.", "negatif"),
        ("Harus menunggu lama untuk konsultasi karena kasir sibuk melayani yang lain.", "negatif"),
        ("Pilihan fungisida berbahan aktif berbeda masih terbatas saat musim hujan.", "negatif"),
        ("Tidak ada informasi stok habis sebelum saya berangkat ke lokasi toko.", "negatif"),
        ("Kualitas semprotan nozel bawaan kurang merata kabutnya.", "negatif"),
        ("Proses penukaran barang yang rusak butuh waktu menunggu konfirmasi.", "negatif"),
        ("Kecewa karena promo potongan harga sudah berakhir tanpa pemberitahuan.", "negatif"),
        ("Beberapa produk non-kimia belum jelas informasi ukurannya.", "negatif"),
        ("Pelayanan terasa kurang fokus ketika banyak pelanggan menumpuk.", "negatif"),
        ("Hama masih muncul lagi karena telat mendapat produk pengganti yang sesuai.", "negatif"),
        ("Nota bon kurang terbaca jelas di bagian catatan jatuh tempo.", "negatif"),
        ("Stok obat patek habis pas musim hujan sedang tinggi serangan.", "negatif"),
        ("Saya kurang puas dengan kondisi segel luar kemasan yang agak terbuka.", "negatif"),
        ("Waktu tunggu penyiapan barang grosir terlalu lama.", "negatif"),
        ("Sangat disayangkan stok obat penting sering telat masuk lagi.", "negatif"),
        ("Barang yang saya terima salah kirim ukuran dan harus balik lagi ke toko.", "negatif"),
        ("Kecewa kemasan botol fungisida bocor dan segelnya sudah agak rusak.", "negatif"),
        ("Stok obat hama yang dicari kosong terus saat musim hujan begini.", "negatif"),
        ("Antrean kasir lambat dan struk belanja kemarin ada kesalahan hitung.", "negatif"),
        ("Harga pupuk naik tinggi tanpa pemberitahuan sebelumnya.", "negatif"),
        ("Pupuk di karung menggumpal keras dan plastiknya sedikit sobek.", "negatif"),
        ("Pelayanan agak lambat ketika banyak pembeli antre di pagi hari.", "negatif"),
        ("Tanggal kedaluwarsa pada botol obat yang dibeli sudah sangat dekat.", "negatif"),
        ("Catatan utang bon di buku sempat selisih sehingga merepotkan cek ulang.", "negatif"),
        ("Kurang puas karena barang pesanan belum disiapkan padahal sudah janji.", "negatif"),
        ("Tutup kemasan cairan perekat tidak rapat dan rembes di plastik belanja.", "negatif"),
        ("Obat pengganti yang dibeli kurang ampuh membasmi ulat di lahan.", "negatif"),
        ("Nozel sprayer bawaan kurang rapat sehingga air menetes saat menyemprot.", "negatif"),
        ("Respon saat menanyakan stok barang lewat pesan agak lama dibalas.", "negatif"),
        ("Harga beberapa produk kemasan kecil terasa mahal dibanding toko lain.", "negatif"),
        ("Label aturan pakai di kemasan sebagian rusak dan susah dibaca petani.", "negatif"),
        ("Proses tukar barang rusak butuh menunggu konfirmasi terlalu lama.", "negatif"),
        ("Stok pupuk NPK andalan habis saat petani sedang butuh pemupukan.", "negatif"),
        ("Kasir sempat keliru memasukkan nama pelanggan pada catatan nota bon.", "negatif"),
        ("Kardus kemasan penyok parah karena tertimpa karung pupuk berat.", "negatif"),
    ]

    out_path = settings.data_dir / "ulasan_pelanggan.csv"
    with out_path.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, fieldnames=["review", "sentiment", "source"])
        writer.writeheader()
        for review, sentiment in reviews:
            writer.writerow({
                "review": review,
                "sentiment": sentiment,
                "source": "ikhsantani_customer_feedback_simulasi",
            })

    return out_path
